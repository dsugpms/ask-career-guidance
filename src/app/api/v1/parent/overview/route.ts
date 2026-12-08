import prisma from '@/lib/prisma';
import { AppError, fail, ok } from '@/server/shared/errors';
import { requireRoles } from '@/server/modules/auth/auth.service';

export async function GET() {
  try {
    const user = await requireRoles(['PARENT', 'ADMIN']);

    const links = await prisma.parentLink.findMany({
      where: {
        parentUserId: user.id,
        isAuthorized: true,
        revokedAt: null,
      },
      include: {
        student: {
          include: {
            user: { select: { fullName: true, phone: true, email: true } },
            applications: {
              where: { deletedAt: null },
              include: {
                preferences: {
                  include: {
                    college: { select: { name: true, city: true } },
                    course: { select: { name: true } },
                  },
                  orderBy: { rank: 'asc' },
                },
                documents: {
                  where: { deletedAt: null },
                  select: { id: true, documentType: true, verificationStatus: true, uploadedAt: true },
                },
                statusHistory: {
                  orderBy: { changedAt: 'desc' },
                  take: 10,
                },
              },
            },
            appointments: {
              include: { counsellor: { select: { fullName: true } } },
              orderBy: { scheduledFor: 'desc' },
            },
          },
        },
      },
    });

    if (links.length === 0) {
      throw new AppError(
        403,
        'NO_AUTHORIZED_STUDENT',
        'No student has currently authorized parent access for your account.'
      );
    }

    return ok({ linkedStudents: links });
  } catch (err) {
    return fail(err);
  }
}
