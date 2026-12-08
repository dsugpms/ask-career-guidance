import prisma from '@/lib/prisma';
import { fail, ok } from '@/server/shared/errors';
import { requirePermission } from '@/server/modules/auth/auth.service';

export async function GET() {
  try {
    await requirePermission('audit:read');

    const [auditLogs, authEvents] = await Promise.all([
      prisma.auditLog.findMany({
        include: { actor: { select: { fullName: true, email: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.authEvent.findMany({
        include: { user: { select: { fullName: true } } },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    return ok({ auditLogs, authEvents });
  } catch (err) {
    return fail(err);
  }
}
