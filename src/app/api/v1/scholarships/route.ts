import { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { slugify } from '@/lib/format';
import { AppError, fail, ok } from '@/server/shared/errors';
import { requireAuth, requirePermission } from '@/server/modules/auth/auth.service';
import { recordAudit } from '@/server/modules/audit/audit.service';

export async function GET(req: NextRequest) {
  try {
    const category = req.nextUrl.searchParams.get('category')?.trim() || '';
    const stream = req.nextUrl.searchParams.get('stream')?.trim() || '';

    const scholarships = await prisma.scholarship.findMany({
      where: {
        deletedAt: null,
        isPublished: true,
        ...(category ? { category } : {}),
        ...(stream ? { applicableStreams: { contains: stream } } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });

    return ok({ scholarships });
  } catch (err) {
    return fail(err);
  }
}

const applySchema = z.object({
  scholarshipId: z.string().uuid(),
  notes: z.string().max(500).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    if (!user.studentId) {
      throw new AppError(403, 'STUDENT_PROFILE_REQUIRED', 'Please sign in as a student to apply for scholarships.');
    }

    const body = await req.json();
    const { scholarshipId, notes } = applySchema.parse(body);

    const scholarship = await prisma.scholarship.findUnique({ where: { id: scholarshipId } });
    if (!scholarship || !scholarship.isPublished || scholarship.deletedAt) {
      throw new AppError(404, 'SCHOLARSHIP_NOT_FOUND', 'Scholarship not found.');
    }

    const existing = await prisma.scholarshipApplication.findFirst({
      where: { scholarshipId, studentId: user.studentId },
    });
    if (existing) {
      throw new AppError(409, 'ALREADY_APPLIED', 'You have already applied for this scholarship.');
    }

    const referenceCode = `ASK-SCH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const app = await prisma.scholarshipApplication.create({
      data: {
        scholarshipId,
        studentId: user.studentId,
        referenceCode,
        notes: notes || null,
      },
    });

    await recordAudit({
      actorId: user.id,
      action: 'SCHOLARSHIP_APPLIED',
      entityType: 'ScholarshipApplication',
      entityId: app.id,
      after: { scholarshipId, referenceCode },
    });

    return ok({ application: app }, 201);
  } catch (err) {
    return fail(err);
  }
}

const createScholarshipSchema = z.object({
  title: z.string().min(4),
  provider: z.string().min(2),
  category: z.string().min(2),
  maxBenefitAmount: z.number().int().nonnegative().optional(),
  benefitSummary: z.string().min(10),
  eligibilityCriteria: z.string().min(10),
  applicableStreams: z.string().min(2),
  deadlineDate: z.string().optional(),
});

export async function PUT(req: NextRequest) {
  try {
    const user = await requirePermission('scholarships:manage');
    const body = await req.json();
    const parsed = createScholarshipSchema.parse(body);

    const scholarship = await prisma.scholarship.create({
      data: {
        slug: `${slugify(parsed.title)}-${Math.floor(100 + Math.random() * 899)}`,
        title: parsed.title,
        provider: parsed.provider,
        category: parsed.category,
        maxBenefitAmount: parsed.maxBenefitAmount ?? null,
        benefitSummary: parsed.benefitSummary,
        eligibilityCriteria: parsed.eligibilityCriteria,
        applicableStreams: parsed.applicableStreams,
        deadlineDate: parsed.deadlineDate ? new Date(parsed.deadlineDate) : null,
      },
    });

    await recordAudit({
      actorId: user.id,
      action: 'SCHOLARSHIP_CREATED',
      entityType: 'Scholarship',
      entityId: scholarship.id,
    });

    return ok({ scholarship }, 201);
  } catch (err) {
    return fail(err);
  }
}
