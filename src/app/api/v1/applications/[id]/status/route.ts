import { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { AppError, fail, ok } from '@/server/shared/errors';
import { requirePermission } from '@/server/modules/auth/auth.service';
import { recordAudit } from '@/server/modules/audit/audit.service';

const statusSchema = z.object({
  toStatus: z.enum([
    'SUBMITTED',
    'UNDER_REVIEW',
    'DOC_CLARIFICATION',
    'VERIFIED',
    'SHORTLISTED',
    'ADMISSION_CONFIRMED',
    'REJECTED',
  ]),
  reason: z.string().min(3, 'Please provide a reason or note for this status change.'),
  confirmedCollege: z.string().optional(),
  confirmedCourse: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const body = await req.json();
    const parsed = statusSchema.parse(body);

    const user =
      parsed.toStatus === 'ADMISSION_CONFIRMED'
        ? await requirePermission('applications:confirm')
        : await requirePermission('applications:verify');

    const { id } = await context.params;
    const app = await prisma.application.findUnique({ where: { id } });
    if (!app || app.deletedAt) {
      throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Application not found.');
    }

    if (parsed.toStatus === 'ADMISSION_CONFIRMED' && (!parsed.confirmedCollege || !parsed.confirmedCourse)) {
      throw new AppError(
        400,
        'CONFIRMATION_DETAILS_REQUIRED',
        'Confirmed college and course are required to confirm admission.'
      );
    }

    const updated = await prisma.application.update({
      where: { id },
      data: {
        status: parsed.toStatus,
        remarks: parsed.reason,
        ...(parsed.toStatus === 'ADMISSION_CONFIRMED'
          ? {
              confirmedAt: new Date(),
              confirmedCollege: parsed.confirmedCollege,
              confirmedCourse: parsed.confirmedCourse,
            }
          : {}),
      },
    });

    await prisma.applicationStatusHistory.create({
      data: {
        applicationId: id,
        fromStatus: app.status,
        toStatus: parsed.toStatus,
        changedById: user.id,
        reason: parsed.reason,
      },
    });

    await recordAudit({
      actorId: user.id,
      action:
        parsed.toStatus === 'ADMISSION_CONFIRMED'
          ? 'ADMISSION_CONFIRMED'
          : 'APPLICATION_STATUS_UPDATED',
      entityType: 'Application',
      entityId: id,
      before: { status: app.status },
      after: { status: parsed.toStatus, reason: parsed.reason },
    });

    return ok({ application: updated });
  } catch (err) {
    return fail(err);
  }
}
