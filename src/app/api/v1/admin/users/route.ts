import { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { AppError, fail, ok } from '@/server/shared/errors';
import { hashPassword, requirePermission } from '@/server/modules/auth/auth.service';
import { recordAudit } from '@/server/modules/audit/audit.service';

export async function GET() {
  try {
    await requirePermission('users:manage');

    const [users, roles, permissions] = await Promise.all([
      prisma.user.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
          userRoles: { include: { role: true } },
          staffProfile: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.role.findMany({
        include: {
          permissions: { include: { permission: true } },
        },
      }),
      prisma.permission.findMany({ orderBy: { module: 'asc' } }),
    ]);

    return ok({ users, roles, permissions });
  } catch (err) {
    return fail(err);
  }
}

const createStaffSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(10).optional(),
  password: z.string().min(8),
  roleCode: z.enum(['ADMIN', 'COUNSELLOR', 'STAFF']),
  designation: z.string().min(2),
  department: z.string().default('Admissions Counselling'),
});

export async function POST(req: NextRequest) {
  try {
    const actor = await requirePermission('users:manage');
    const body = await req.json();
    const parsed = createStaffSchema.parse(body);

    const role = await prisma.role.findUnique({ where: { code: parsed.roleCode } });
    if (!role) throw new AppError(400, 'INVALID_ROLE', 'Role not found.');

    const existing = await prisma.user.findUnique({ where: { email: parsed.email.toLowerCase() } });
    if (existing) throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists.');

    const passwordHash = await hashPassword(parsed.password);
    const staffCount = await prisma.staffProfile.count();
    const employeeId = `ASK-EMP-${String(staffCount + 10).padStart(3, '0')}`;

    const user = await prisma.user.create({
      data: {
        fullName: parsed.fullName.trim(),
        email: parsed.email.trim().toLowerCase(),
        phone: parsed.phone?.trim() || null,
        passwordHash,
        userRoles: { create: { roleId: role.id } },
        staffProfile: {
          create: {
            employeeId,
            designation: parsed.designation,
            department: parsed.department,
            isAvailableForAutoAssign: parsed.roleCode === 'COUNSELLOR',
          },
        },
      },
      select: { id: true, fullName: true, email: true },
    });

    await recordAudit({
      actorId: actor.id,
      action: 'STAFF_USER_CREATED',
      entityType: 'User',
      entityId: user.id,
      after: { email: user.email, role: parsed.roleCode },
    });

    return ok({ user }, 201);
  } catch (err) {
    return fail(err);
  }
}

const toggleUserSchema = z.object({
  userId: z.string().uuid(),
  isActive: z.boolean(),
});

export async function PATCH(req: NextRequest) {
  try {
    const actor = await requirePermission('users:manage');
    const body = await req.json();
    const { userId, isActive } = toggleUserSchema.parse(body);

    if (userId === actor.id && !isActive) {
      throw new AppError(400, 'CANNOT_DISABLE_SELF', 'You cannot deactivate your own active session.');
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { isActive },
      select: { id: true, fullName: true, isActive: true },
    });

    await recordAudit({
      actorId: actor.id,
      action: 'USER_STATUS_CHANGED',
      entityType: 'User',
      entityId: userId,
      after: { isActive },
    });

    return ok({ user: updated });
  } catch (err) {
    return fail(err);
  }
}
