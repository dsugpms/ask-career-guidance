import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { fail, ok } from '@/server/shared/errors';
import { requirePermission } from '@/server/modules/auth/auth.service';

export async function GET(req: NextRequest) {
  try {
    await requirePermission('reports:view');

    const period = req.nextUrl.searchParams.get('period') || 'monthly';
    const format = req.nextUrl.searchParams.get('format') || 'json';

    const now = new Date();
    const days = period === 'daily' ? 1 : period === 'weekly' ? 7 : 30;
    const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

    const leads = await prisma.lead.findMany({
      where: { deletedAt: null, createdAt: { gte: since } },
      include: {
        source: true,
        assignedTo: { select: { fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const applications = await prisma.application.findMany({
      where: { deletedAt: null, createdAt: { gte: since } },
      include: {
        student: { include: { user: { select: { fullName: true, phone: true } } } },
        preferences: {
          include: {
            college: { select: { name: true } },
            course: { select: { name: true, stream: true } },
          },
          orderBy: { rank: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (format === 'csv') {
      const escapeCsv = (val: string | null | undefined) => {
        const s = (val ?? '').replace(/"/g, '""');
        return `"${s}"`;
      };

      const rows = [
        [
          'Reference',
          'Name',
          'Phone',
          'District',
          'Stream',
          'Course',
          'Source',
          'Counsellor',
          'Status',
          'Created At',
        ].join(','),
        ...leads.map((l) =>
          [
            escapeCsv(l.referenceCode),
            escapeCsv(l.fullName),
            escapeCsv(l.phone),
            escapeCsv(l.district),
            escapeCsv(l.interestedStream),
            escapeCsv(l.interestedCourse),
            escapeCsv(l.source.name),
            escapeCsv(l.assignedTo?.fullName ?? 'Unassigned'),
            escapeCsv(l.status),
            escapeCsv(l.createdAt.toISOString()),
          ].join(',')
        ),
      ];

      return new NextResponse(rows.join('\n'), {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="ask-crm-report-${period}.csv"`,
        },
      });
    }

    return ok({
      period,
      since: since.toISOString(),
      summary: {
        leadsInPeriod: leads.length,
        applicationsInPeriod: applications.length,
        confirmedInPeriod: leads.filter((l) => l.status === 'ADMISSION_CONFIRMED').length,
      },
      leads,
      applications,
    });
  } catch (err) {
    return fail(err);
  }
}
