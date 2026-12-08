import { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { AppError, fail, ok } from '@/server/shared/errors';
import { requirePermission } from '@/server/modules/auth/auth.service';
import { recordAudit } from '@/server/modules/audit/audit.service';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const college = await prisma.college.findUnique({
      where: { slug },
      include: {
        university: true,
        campuses: true,
        departments: true,
        courses: {
          where: { deletedAt: null, isPublished: true },
          include: {
            department: { select: { name: true } },
            eligibilityRules: true,
            feeStructures: { orderBy: { tuitionFeePerYear: 'asc' } },
          },
        },
      },
    });

    if (!college || college.deletedAt || !college.isPublished) {
      throw new AppError(404, 'COLLEGE_NOT_FOUND', 'College profile not found.');
    }

    return ok({ college });
  } catch (err) {
    return fail(err);
  }
}

const patchCollegeSchema = z.object({
  name: z.string().min(3).optional(),
  overview: z.string().min(10).optional(),
  accreditation: z.string().optional(),
  isPublished: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  hostelDetails: z.string().optional(),
  updateFeeId: z.string().optional(),
  newTuitionFeePerYear: z.number().int().positive().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await requirePermission('institutions:manage');
    const { slug } = await context.params;
    const body = await req.json();
    const parsed = patchCollegeSchema.parse(body);

    const existing = await prisma.college.findUnique({ where: { slug } });
    if (!existing) {
      throw new AppError(404, 'COLLEGE_NOT_FOUND', 'College not found.');
    }

    if (parsed.updateFeeId && parsed.newTuitionFeePerYear) {
      await prisma.feeStructure.update({
        where: { id: parsed.updateFeeId },
        data: { tuitionFeePerYear: parsed.newTuitionFeePerYear },
      });
    }

    const updated = await prisma.college.update({
      where: { slug },
      data: {
        ...(parsed.name !== undefined ? { name: parsed.name } : {}),
        ...(parsed.overview !== undefined ? { overview: parsed.overview } : {}),
        ...(parsed.accreditation !== undefined ? { accreditation: parsed.accreditation } : {}),
        ...(parsed.isPublished !== undefined ? { isPublished: parsed.isPublished } : {}),
        ...(parsed.isFeatured !== undefined ? { isFeatured: parsed.isFeatured } : {}),
        ...(parsed.hostelDetails !== undefined ? { hostelDetails: parsed.hostelDetails } : {}),
      },
    });

    await recordAudit({
      actorId: user.id,
      action: 'COLLEGE_UPDATED',
      entityType: 'College',
      entityId: existing.id,
      before: { name: existing.name, isPublished: existing.isPublished },
      after: { name: updated.name, isPublished: updated.isPublished, feeUpdated: parsed.updateFeeId ?? null },
    });

    return ok({ college: updated });
  } catch (err) {
    return fail(err);
  }
}
