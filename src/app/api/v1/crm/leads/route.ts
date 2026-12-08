import { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { AppError, fail, ok } from '@/server/shared/errors';
import { requireAuth, requirePermission } from '@/server/modules/auth/auth.service';
import { canViewAllLeads, createLead } from '@/server/modules/crm/crm.service';
import { recordAudit } from '@/server/modules/audit/audit.service';

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const isStaffOrAdmin = canViewAllLeads(user);
    const isCounsellor = user.roles.includes('COUNSELLOR');

    if (!isStaffOrAdmin && !isCounsellor) {
      throw new AppError(403, 'FORBIDDEN', 'CRM access requires counsellor or staff permissions.');
    }

    const sp = req.nextUrl.searchParams;
    const status = sp.get('status')?.trim() || '';
    const sourceCode = sp.get('source')?.trim() || '';
    const q = sp.get('q')?.trim() || '';
    const duplicatesOnly = sp.get('duplicates') === 'true';
    const assignedTo = sp.get('assignedTo')?.trim() || '';

    const leads = await prisma.lead.findMany({
      where: {
        deletedAt: null,
        ...(isStaffOrAdmin
          ? assignedTo
            ? { assignedToId: assignedTo }
            : {}
          : { assignedToId: user.id }),
        ...(status ? { status } : {}),
        ...(duplicatesOnly ? { duplicateFlag: true } : {}),
        ...(sourceCode ? { source: { code: sourceCode } } : {}),
        ...(q
          ? {
              OR: [
                { fullName: { contains: q } },
                { phone: { contains: q } },
                { referenceCode: { contains: q } },
                { interestedCourse: { contains: q } },
              ],
            }
          : {}),
      },
      include: {
        source: true,
        assignedTo: { select: { id: true, fullName: true, email: true } },
        _count: { select: { notes: true, followUps: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });

    const counsellors = isStaffOrAdmin
      ? await prisma.user.findMany({
          where: {
            isActive: true,
            deletedAt: null,
            userRoles: { some: { role: { code: { in: ['COUNSELLOR', 'ADMIN'] } } } },
          },
          select: { id: true, fullName: true, email: true },
        })
      : [];

    const sources = await prisma.leadSource.findMany({ where: { isActive: true } });

    return ok({ leads, counsellors, sources });
  } catch (err) {
    return fail(err);
  }
}

const createManualLeadSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().min(10),
  email: z.string().email().optional().or(z.literal('')),
  district: z.string().optional(),
  interestedStream: z.string().optional(),
  interestedCourse: z.string().optional(),
  preferredCollege: z.string().optional(),
  preferredLocation: z.string().optional(),
  academicSummary: z.string().optional(),
  enquiryMessage: z.string().optional(),
  sourceCode: z.string().default('WALK_IN'),
  priority: z.enum(['HIGH', 'NORMAL', 'LOW']).default('NORMAL'),
  assignedToId: z.string().optional().nullable(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermission('leads:write');
    const body = await req.json();
    const parsed = createManualLeadSchema.parse(body);

    const lead = await createLead({
      ...parsed,
      email: parsed.email || null,
      createdById: user.id,
      assignedToId:
        parsed.assignedToId ??
        (user.roles.includes('COUNSELLOR') && !canViewAllLeads(user) ? user.id : null),
    });

    return ok({ lead }, 201);
  } catch (err) {
    return fail(err);
  }
}

const bulkAssignSchema = z.object({
  leadIds: z.array(z.string().uuid()).min(1),
  assignedToId: z.string().uuid(),
});

export async function PATCH(req: NextRequest) {
  try {
    const user = await requirePermission('leads:assign');
    const body = await req.json();
    const { leadIds, assignedToId } = bulkAssignSchema.parse(body);

    await prisma.lead.updateMany({
      where: { id: { in: leadIds } },
      data: { assignedToId, status: 'ASSIGNED' },
    });

    await recordAudit({
      actorId: user.id,
      action: 'LEADS_BULK_ASSIGNED',
      entityType: 'Lead',
      entityId: leadIds.join(','),
      after: { assignedToId, count: leadIds.length },
    });

    return ok({ updatedCount: leadIds.length });
  } catch (err) {
    return fail(err);
  }
}
