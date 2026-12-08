import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { fail, ok } from '@/server/shared/errors';
import { requirePermission } from '@/server/modules/auth/auth.service';

export async function GET(req: NextRequest) {
  try {
    await requirePermission('applications:read_all');
    const status = req.nextUrl.searchParams.get('status')?.trim() || '';
    const q = req.nextUrl.searchParams.get('q')?.trim() || '';

    const applications = await prisma.application.findMany({
      where: {
        deletedAt: null,
        ...(status ? { status } : {}),
        ...(q
          ? {
              OR: [
                { applicationNumber: { contains: q } },
                { student: { user: { fullName: { contains: q } } } },
                { student: { user: { phone: { contains: q } } } },
              ],
            }
          : {}),
      },
      include: {
        student: {
          include: {
            user: { select: { fullName: true, phone: true, email: true } },
            guardians: true,
            academicRecords: true,
          },
        },
        preferences: {
          include: {
            college: { select: { name: true, city: true } },
            course: { select: { name: true, stream: true } },
          },
          orderBy: { rank: 'asc' },
        },
        documents: {
          where: { deletedAt: null },
          include: {
            verifications: {
              include: { reviewer: { select: { fullName: true } } },
              orderBy: { reviewedAt: 'desc' },
            },
          },
        },
        statusHistory: {
          include: { changedBy: { select: { fullName: true } } },
          orderBy: { changedAt: 'desc' },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: 150,
    });

    return ok({ applications });
  } catch (err) {
    return fail(err);
  }
}
