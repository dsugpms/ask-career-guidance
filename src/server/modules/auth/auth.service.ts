import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { AppError } from '@/server/shared/errors';

export const SESSION_COOKIE_NAME = 'ask_session';
const SESSION_DURATION_HOURS = 12;

function getJwtSecret() {
  const secret =
    process.env.JWT_SECRET || 'ask-career-guidance-dev-fallback-secret-2026';
  return new TextEncoder().encode(secret);
}

export interface AuthSessionUser {
  id: string;
  email: string | null;
  phone: string | null;
  fullName: string;
  roles: string[];
  permissions: string[];
  studentId: string | null;
  staffEmployeeId: string | null;
  jti: string;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function hashOtp(code: string): string {
  return crypto.createHash('sha256').update(code).digest('hex');
}

export async function createUserSession(
  userId: string,
  meta?: { userAgent?: string | null; ipAddress?: string | null }
) {
  const jti = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_HOURS * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      userId,
      tokenJti: jti,
      userAgent: meta?.userAgent ?? null,
      ipAddress: meta?.ipAddress ?? null,
      expiresAt,
    },
  });

  await prisma.user.update({
    where: { id: userId },
    data: { lastLoginAt: new Date() },
  });

  const token = await new SignJWT({ sub: userId, jti })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_HOURS}h`)
    .sign(getJwtSecret());

  return { token, expiresAt, jti };
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<AuthSessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    const userId = payload.sub;
    const jti = typeof payload.jti === 'string' ? payload.jti : null;
    if (!userId || !jti) return null;

    const session = await prisma.session.findUnique({
      where: { tokenJti: jti },
    });

    if (!session || session.revokedAt || session.expiresAt < new Date()) {
      return null;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
        studentProfile: { select: { id: true } },
        staffProfile: { select: { employeeId: true } },
      },
    });

    if (!user || !user.isActive || user.deletedAt) {
      return null;
    }

    const roles = user.userRoles.map((ur) => ur.role.code);
    const permSet = new Set<string>();
    for (const ur of user.userRoles) {
      for (const rp of ur.role.permissions) {
        permSet.add(rp.permission.code);
      }
    }

    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      fullName: user.fullName,
      roles,
      permissions: Array.from(permSet),
      studentId: user.studentProfile?.id ?? null,
      staffEmployeeId: user.staffProfile?.employeeId ?? null,
      jti,
    };
  } catch {
    return null;
  }
}

export async function requireAuth(): Promise<AuthSessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Authentication is required.');
  }
  return user;
}

export async function requireRoles(allowedRoles: string[]): Promise<AuthSessionUser> {
  const user = await requireAuth();
  const hasRole = user.roles.some((r) => allowedRoles.includes(r));
  if (!hasRole) {
    throw new AppError(
      403,
      'FORBIDDEN',
      'You do not have permission to perform this action.'
    );
  }
  return user;
}

export async function requirePermission(permissionCode: string): Promise<AuthSessionUser> {
  const user = await requireAuth();
  if (user.roles.includes('ADMIN') || user.permissions.includes(permissionCode)) {
    return user;
  }
  throw new AppError(
    403,
    'FORBIDDEN',
    `Missing required permission: ${permissionCode}`
  );
}
