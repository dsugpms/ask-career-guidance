import { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { normalizePhone } from '@/lib/format';
import { AppError, fail, ok } from '@/server/shared/errors';
import { enforceRateLimit } from '@/server/shared/rate-limit';
import { hashOtp } from '@/server/modules/auth/auth.service';
import { dispatchNotification } from '@/server/modules/notifications/notification.service';

const otpRequestSchema = z.object({
  phone: z.string().min(10).max(15),
  purpose: z.enum(['LOGIN', 'REGISTER', 'PARENT_ACCESS']).default('LOGIN'),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') ?? 'local';
    const body = await req.json();
    const parsed = otpRequestSchema.parse(body);
    const phone = normalizePhone(parsed.phone);

    enforceRateLimit(`otp:${ip}:${phone}`, 6, 60_000);

    if (parsed.purpose === 'LOGIN') {
      const existing = await prisma.user.findUnique({ where: { phone } });
      if (!existing) {
        throw new AppError(
          404,
          'ACCOUNT_NOT_FOUND',
          'No registered account found for this mobile number. Please register first.'
        );
      }
    }

    if (parsed.purpose === 'PARENT_ACCESS') {
      const parent = await prisma.user.findUnique({
        where: { phone },
        include: {
          parentLinks: { where: { isAuthorized: true, revokedAt: null } },
        },
      });
      if (!parent || parent.parentLinks.length === 0) {
        throw new AppError(
          403,
          'PARENT_NOT_AUTHORIZED',
          'No authorized student link found for this parent mobile number.'
        );
      }
    }

    // Generate 6-digit OTP
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.otpChallenge.create({
      data: {
        phone,
        purpose: parsed.purpose,
        codeHash: hashOtp(otp),
        expiresAt,
      },
    });

    await prisma.authEvent.create({
      data: {
        identifier: phone,
        eventType: 'OTP_SENT',
        ipAddress: ip,
        details: `Purpose: ${parsed.purpose}`,
      },
    });

    await dispatchNotification({
      templateCode: 'OTP_LOGIN_SMS',
      channel: 'SMS',
      recipient: phone,
      variables: { otp },
      fallbackBody: `Your ASK Career Guidance OTP is ${otp}. Valid for 10 minutes.`,
    });

    // In non-production UAT mode, return previewOtp so evaluators can test OTP flows without external SMS gateway
    const isProduction = process.env.APP_ENV === 'production';

    return ok({
      phone,
      expiresInSeconds: 600,
      message: 'Verification OTP sent to your mobile number.',
      ...(isProduction ? {} : { uatPreviewOtp: otp }),
    });
  } catch (err) {
    return fail(err);
  }
}
