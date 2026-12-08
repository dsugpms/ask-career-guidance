import { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { slugify } from '@/lib/format';
import { fail, ok } from '@/server/shared/errors';
import { requirePermission } from '@/server/modules/auth/auth.service';
import { recordAudit } from '@/server/modules/audit/audit.service';

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const q = sp.get('q')?.trim() || '';
    const stream = sp.get('stream')?.trim() || '';
    const city = sp.get('city')?.trim() || '';
    const type = sp.get('type')?.trim() || '';
    const includeUnpublished = sp.get('all') === 'true';

    const colleges = await prisma.college.findMany({
      where: {
        deletedAt: null,
        ...(includeUnpublished ? {} : { isPublished: true }),
        ...(type ? { institutionType: type } : {}),
        ...(city ? { city: { contains: city } } : {}),
        ...(q
          ? {
              OR: [
                { name: { contains: q } },
                { city: { contains: q } },
                { district: { contains: q } },
                { courses: { some: { name: { contains: q }, deletedAt: null } } },
              ],
            }
          : {}),
        ...(stream
          ? {
              courses: { some: { stream, deletedAt: null, isPublished: true } },
            }
          : {}),
      },
      include: {
        university: { select: { id: true, name: true, shortName: true } },
        campuses: true,
        courses: {
          where: { deletedAt: null, ...(includeUnpublished ? {} : { isPublished: true }) },
          include: {
            eligibilityRules: true,
            feeStructures: { orderBy: { tuitionFeePerYear: 'asc' } },
          },
        },
      },
      orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
    });

    const universities = await prisma.university.findMany({
      where: { deletedAt: null, isPublished: true },
      include: { _count: { select: { colleges: true } } },
      orderBy: { name: 'asc' },
    });

    return ok({ colleges, universities });
  } catch (err) {
    return fail(err);
  }
}

const createCollegeSchema = z.object({
  name: z.string().min(3),
  shortCode: z.string().optional(),
  universityId: z.string().optional().nullable(),
  institutionType: z.string().min(2),
  ownership: z.string().default('Private Self-Financing'),
  accreditation: z.string().optional(),
  city: z.string().min(2),
  district: z.string().min(2),
  overview: z.string().min(10),
  hostelAvailable: z.boolean().default(true),
  hostelDetails: z.string().optional(),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
  courseName: z.string().optional(),
  courseStream: z.string().optional(),
  courseDegreeLevel: z.string().optional(),
  courseDurationYears: z.number().optional(),
  tuitionFeePerYear: z.number().optional(),
  eligibilitySummary: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermission('institutions:manage');
    const body = await req.json();
    const data = createCollegeSchema.parse(body);

    const baseSlug = slugify(data.name);
    const uniqueSlug = `${baseSlug}-${Math.floor(100 + Math.random() * 899)}`;

    const college = await prisma.college.create({
      data: {
        slug: uniqueSlug,
        universityId: data.universityId || null,
        name: data.name.trim(),
        shortCode: data.shortCode || null,
        institutionType: data.institutionType,
        ownership: data.ownership,
        accreditation: data.accreditation || null,
        city: data.city.trim(),
        district: data.district.trim(),
        overview: data.overview.trim(),
        hostelAvailable: data.hostelAvailable,
        hostelDetails: data.hostelDetails || null,
        isFeatured: data.isFeatured,
        isPublished: data.isPublished,
        campuses: {
          create: {
            name: `${data.city.trim()} Main Campus`,
            address: `${data.city.trim()}, ${data.district.trim()}, Tamil Nadu`,
            city: data.city.trim(),
            isMain: true,
          },
        },
        ...(data.courseName
          ? {
              courses: {
                create: {
                  slug: `${slugify(data.courseName)}-${Math.floor(100 + Math.random() * 899)}`,
                  name: data.courseName,
                  degreeLevel: data.courseDegreeLevel || 'UG',
                  stream: data.courseStream || data.institutionType,
                  durationYears: data.courseDurationYears || 4,
                  eligibilityRules: {
                    create: {
                      minimumPercent: 45,
                      requiredSubjects: data.eligibilitySummary || '10+2 Recognised Board Pass',
                    },
                  },
                  feeStructures: data.tuitionFeePerYear
                    ? {
                        create: {
                          academicYear: '2026-27',
                          quotaType: 'Counselling / Merit',
                          tuitionFeePerYear: data.tuitionFeePerYear,
                        },
                      }
                    : undefined,
                },
              },
            }
          : {}),
      },
      include: { courses: true, campuses: true },
    });

    await recordAudit({
      actorId: user.id,
      action: 'COLLEGE_CREATED',
      entityType: 'College',
      entityId: college.id,
      after: { name: college.name, city: college.city },
    });

    return ok({ college }, 201);
  } catch (err) {
    return fail(err);
  }
}
