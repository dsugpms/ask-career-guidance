import { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { normalizePhone } from '@/lib/format';
import { AppError, fail, ok } from '@/server/shared/errors';
import { enforceRateLimit } from '@/server/shared/rate-limit';
import {
  createUserSession,
  hashOtp,
  setSessionCookie,
} from '@/server/modules/auth/auth.service';

const verifySchema = z.object({
  phone: z.string().min(10).max(15),
  otp: z.string().length(6),
  purpose: z.enum(['LOGIN', 'REGISTER', 'PARENT_ACCESS']).default('LOGIN'),
  fullName: z.string().min(2).max(100).optional(),
  email: z.string().email().optional().or(z.literal('')),
  district: z.string().max(80).optional(),
  consentAccepted: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') ?? 'local';
    const body = await req.json();
    const parsed = verifySchema.parse(body);
    const phone = normalizePhone(parsed.phone);

    enforceRateLimit(`otp-verify:${ip}:${phone}`, 12, 60_000);

    const challenge = await prisma.otpChallenge.findFirst({
      where: {
        phone,
        purpose: parsed.purpose,
        consumedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!challenge || challenge.expiresAt < new Date()) {
      throw new AppError(400, 'OTP_EXPIRED', 'OTP has expired. Please request a new code.');
    }

    if (challenge.attempts >= 5) {
      throw new AppError(429, 'OTP_LOCKED', 'Too many incorrect attempts. Please request a fresh OTP.');
    }

    if (challenge.codeHash !== hashOtp(parsed.otp)) {
      await prisma.otpChallenge.update({
        where: { id: challenge.id },
        data: { attempts: { increment: 1 } },
      });
      throw new AppError(401, 'OTP_INVALID', 'Incorrect OTP code.');
    }

    await prisma.otpChallenge.update({
      where: { id: challenge.id },
      data: { consumedAt: new Date() },
    });

    let user = await prisma.user.findUnique({
      where: { phone },
      include: { userRoles: { include: { role: true } } },
    });

    if (parsed.purpose === 'REGISTER') {
      if (!parsed.consentAccepted) {
        throw new AppError(
          400,
          'CONSENT_REQUIRED',
          'Please accept the Data Privacy & Consent Notice to register.'
        );
      }
      if (!user) {
        if (!parsed.fullName) {
          throw new AppError(400, 'FULL_NAME_REQUIRED', 'Full name is required for registration.');
        }
        const studentRole = await prisma.role.findUnique({ where: { code: 'STUDENT' } });
        if (!studentRole) {
          throw new AppError(500, 'ROLE_MISSING', 'STUDENT role is not configured.');
        }

        const studentCount = await prisma.student.count();
        const studentCode = `ASK-STU-${new Date().getFullYear()}-${String(studentCount + 1).padStart(3, '0')}`;

        user = await prisma.user.create({
          data: {
            fullName: parsed.fullName.trim(),
            phone,
            email: parsed.email ? parsed.email.trim().toLowerCase() : null,
            userRoles: { create: { roleId: studentRole.id } },
            studentProfile: {
              create: {
                studentCode,
                district: parsed.district?.trim() || 'Perambalur',
                consents: {
                  create: {
                    consentType: 'DATA_PROCESSING',
                    granted: true,
                    policyVersion: '2026.1',
                  },
                },
              },
            },
          },
          include: { userRoles: { include: { role: true } } },
        });
      }
    }

    if (!user || !user.isActive || user.deletedAt) {
      throw new AppError(404, 'USER_NOT_FOUND', 'User account not found or inactive.');
    }

    const { token, expiresAt } = await createUserSession(user.id, {
      userAgent: req.headers.get('user-agent'),
      ipAddress: ip,
    });
    await setSessionCookie(token, expiresAt);

    await prisma.authEvent.create({
      data: {
        userId: user.id,
        identifier: phone,
        eventType: 'OTP_VERIFIED',
        ipAddress: ip,
      },
    });

    const roles = user.userRoles.map((ur) => ur.role.code);

    return ok({
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        roles,
      },
    });
  } catch (err) {
    return fail(err);
  }
}
