import prisma from '@/lib/prisma';
import { fail, ok } from '@/server/shared/errors';
import { requireRoles } from '@/server/modules/auth/auth.service';

export async function GET() {
  try {
    await requireRoles(['ADMIN', 'STAFF', 'COUNSELLOR']);

    const [
      totalLeads,
      newLeads,
      counsellingLeads,
      confirmedLeadAdmissions,
      totalApplications,
      submittedApplications,
      confirmedAppAdmissions,
      pendingFollowUps,
      pendingDocs,
      totalColleges,
      totalCourses,
      leadsByStatus,
      leadsBySource,
      counsellors,
      recentMessages,
      upcomingAppointments,
    ] = await Promise.all([
      prisma.lead.count({ where: { deletedAt: null } }),
      prisma.lead.count({ where: { deletedAt: null, status: 'NEW' } }),
      prisma.lead.count({ where: { deletedAt: null, status: 'COUNSELLING' } }),
      prisma.lead.count({ where: { deletedAt: null, status: 'ADMISSION_CONFIRMED' } }),
      prisma.application.count({ where: { deletedAt: null } }),
      prisma.application.count({ where: { deletedAt: null, status: { not: 'DRAFT' } } }),
      prisma.application.count({ where: { deletedAt: null, status: 'ADMISSION_CONFIRMED' } }),
      prisma.followUp.count({ where: { status: 'PENDING' } }),
      prisma.applicationDocument.count({ where: { deletedAt: null, verificationStatus: 'PENDING' } }),
      prisma.college.count({ where: { deletedAt: null, isPublished: true } }),
      prisma.course.count({ where: { deletedAt: null, isPublished: true } }),
      prisma.lead.groupBy({
        by: ['status'],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
      prisma.lead.groupBy({
        by: ['sourceId'],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
      prisma.user.findMany({
        where: {
          deletedAt: null,
          userRoles: { some: { role: { code: 'COUNSELLOR' } } },
        },
        select: {
          id: true,
          fullName: true,
          email: true,
          assignedLeads: {
            where: { deletedAt: null },
            select: { status: true },
          },
        },
      }),
      prisma.outboundMessage.findMany({
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
      prisma.appointment.findMany({
        where: { status: 'SCHEDULED' },
        include: {
          lead: { select: { fullName: true, phone: true } },
          counsellor: { select: { fullName: true } },
        },
        orderBy: { scheduledFor: 'asc' },
        take: 10,
      }),
    ]);

    const sources = await prisma.leadSource.findMany();
    const sourceNameMap = new Map(sources.map((s) => [s.id, s.name]));

    const sourceBreakdown = leadsBySource.map((item) => ({
      source: sourceNameMap.get(item.sourceId) ?? 'Other',
      count: item._count._all,
    }));

    const counsellorPerformance = counsellors.map((c) => {
      const assigned = c.assignedLeads.length;
      const converted = c.assignedLeads.filter((l) => l.status === 'ADMISSION_CONFIRMED').length;
      const active = c.assignedLeads.filter(
        (l) => !['ADMISSION_CONFIRMED', 'NOT_INTERESTED', 'LOST'].includes(l.status)
      ).length;
      return {
        id: c.id,
        fullName: c.fullName,
        email: c.email,
        assigned,
        active,
        converted,
        conversionRate: assigned > 0 ? Math.round((converted / assigned) * 100) : 0,
      };
    });

    return ok({
      kpis: {
        totalLeads,
        newLeads,
        counsellingLeads,
        confirmedAdmissions: Math.max(confirmedLeadAdmissions, confirmedAppAdmissions),
        totalApplications,
        submittedApplications,
        pendingFollowUps,
        pendingDocs,
        totalColleges,
        totalCourses,
      },
      funnel: leadsByStatus.map((s) => ({ status: s.status, count: s._count._all })),
      sourceBreakdown,
      counsellorPerformance,
      recentMessages,
      upcomingAppointments,
    });
  } catch (err) {
    return fail(err);
  }
}
