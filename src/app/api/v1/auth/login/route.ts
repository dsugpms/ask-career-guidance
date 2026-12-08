import { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { AppError, fail, ok } from '@/server/shared/errors';
import { enforceRateLimit } from '@/server/shared/rate-limit';
import {
  createUserSession,
  setSessionCookie,
  verifyPassword,
} from '@/server/modules/auth/auth.service';

const loginSchema = z.object({
  identifier: z.string().min(3),
  password: z.string().min(6),
});

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for') ?? 'local';
    enforceRateLimit(`login:${ip}`, 20, 60_000);

    const body = await req.json();
    const { identifier, password } = loginSchema.parse(body);
    const trimmed = identifier.trim().toLowerCase();

    const user = await prisma.user.findFirst({
      where: {
        deletedAt: null,
        OR: [{ email: trimmed }, { phone: identifier.trim() }],
      },
      include: {
        userRoles: { include: { role: true } },
      },
    });

    if (!user || !user.passwordHash || !user.isActive) {
      await prisma.authEvent.create({
        data: {
          identifier: trimmed,
          eventType: 'LOGIN_FAILED',
          ipAddress: ip,
          details: 'Invalid user or inactive account',
        },
      });
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email/phone or password.');
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      await prisma.authEvent.create({
        data: {
          userId: user.id,
          identifier: trimmed,
          eventType: 'LOGIN_FAILED',
          ipAddress: ip,
          details: 'Incorrect password',
        },
      });
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email/phone or password.');
    }

    const { token, expiresAt } = await createUserSession(user.id, {
      userAgent: req.headers.get('user-agent'),
      ipAddress: ip,
    });
    await setSessionCookie(token, expiresAt);

    await prisma.authEvent.create({
      data: {
        userId: user.id,
        identifier: trimmed,
        eventType: 'LOGIN_SUCCESS',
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
