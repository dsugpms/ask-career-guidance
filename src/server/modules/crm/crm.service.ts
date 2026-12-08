import prisma from '@/lib/prisma';
import { normalizePhone } from '@/lib/format';
import { AppError } from '@/server/shared/errors';
import { AuthSessionUser } from '@/server/modules/auth/auth.service';
import { recordAudit } from '@/server/modules/audit/audit.service';
import { dispatchNotification } from '@/server/modules/notifications/notification.service';

export interface CreateLeadInput {
  fullName: string;
  phone: string;
  email?: string | null;
  district?: string | null;
  state?: string | null;
  interestedStream?: string | null;
  interestedCourse?: string | null;
  preferredCollege?: string | null;
  preferredLocation?: string | null;
  academicSummary?: string | null;
  enquiryMessage?: string | null;
  sourceCode: string;
  priority?: 'HIGH' | 'NORMAL' | 'LOW';
  assignedToId?: string | null;
  createdById?: string | null;
  scheduleAppointmentFor?: string | null;
  appointmentMode?: 'IN_PERSON' | 'VIDEO' | 'PHONE';
}

async function nextLeadReference(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.lead.count();
  const seq = String(count + 1).padStart(4, '0');
  const randomSuffix = Math.floor(10 + Math.random() * 89);
  return `ASK-LD-${year}-${seq}${randomSuffix}`;
}

async function resolveAutoAssignee(): Promise<string | null> {
  const setting = await prisma.systemSetting.findUnique({
    where: { key: 'AUTO_ASSIGN_STRATEGY' },
  });
  if (setting && setting.value === 'MANUAL') return null;

  const counsellors = await prisma.user.findMany({
    where: {
      isActive: true,
      deletedAt: null,
      userRoles: { some: { role: { code: 'COUNSELLOR' } } },
      staffProfile: { is: { isAvailableForAutoAssign: true } },
    },
    include: {
      _count: {
        select: {
          assignedLeads: {
            where: {
              deletedAt: null,
              status: { notIn: ['ADMISSION_CONFIRMED', 'NOT_INTERESTED', 'LOST'] },
            },
          },
        },
      },
      staffProfile: true,
    },
  });

  if (counsellors.length === 0) return null;

  // Least-loaded counsellor under capacity
  const sorted = counsellors
    .filter((c) => c._count.assignedLeads < (c.staffProfile?.maxActiveLeads ?? 50))
    .sort((a, b) => a._count.assignedLeads - b._count.assignedLeads);

  return sorted[0]?.id ?? null;
}

export async function createLead(input: CreateLeadInput) {
  const phone = normalizePhone(input.phone);

  const source = await prisma.leadSource.findUnique({
    where: { code: input.sourceCode },
  });
  if (!source) {
    throw new AppError(400, 'INVALID_SOURCE', `Unknown lead source: ${input.sourceCode}`);
  }

  // Deduplication check by normalized phone or non-empty email
  const existingDuplicate = await prisma.lead.findFirst({
    where: {
      deletedAt: null,
      OR: [
        { phone },
        ...(input.email ? [{ email: input.email.trim().toLowerCase() }] : []),
      ],
    },
    orderBy: { createdAt: 'asc' },
  });

  let assigneeId = input.assignedToId ?? null;
  if (!assigneeId) {
    assigneeId = await resolveAutoAssignee();
  }

  const referenceCode = await nextLeadReference();
  const status = assigneeId ? 'ASSIGNED' : 'NEW';

  const lead = await prisma.lead.create({
    data: {
      referenceCode,
      fullName: input.fullName.trim(),
      phone,
      email: input.email ? input.email.trim().toLowerCase() : null,
      district: input.district?.trim() || null,
      state: input.state?.trim() || 'Tamil Nadu',
      interestedStream: input.interestedStream || null,
      interestedCourse: input.interestedCourse || null,
      preferredCollege: input.preferredCollege || null,
      preferredLocation: input.preferredLocation || null,
      academicSummary: input.academicSummary || null,
      enquiryMessage: input.enquiryMessage || null,
      status,
      priority: input.priority ?? 'NORMAL',
      sourceId: source.id,
      assignedToId: assigneeId,
      createdById: input.createdById ?? null,
      duplicateFlag: Boolean(existingDuplicate),
      duplicateOfLeadId: existingDuplicate?.id ?? null,
    },
    include: {
      source: true,
      assignedTo: { select: { id: true, fullName: true, email: true } },
    },
  });

  if (input.scheduleAppointmentFor) {
    const dt = new Date(input.scheduleAppointmentFor);
    if (!Number.isNaN(dt.getTime())) {
      await prisma.appointment.create({
        data: {
          leadId: lead.id,
          counsellorId: assigneeId,
          scheduledFor: dt,
          mode: input.appointmentMode ?? 'IN_PERSON',
          topic: input.interestedCourse
            ? `Career Counselling: ${input.interestedCourse}`
            : 'Admission & Career Guidance Consultation',
          notes: input.enquiryMessage ?? undefined,
        },
      });
    }
  }

  await recordAudit({
    actorId: input.createdById ?? null,
    action: 'LEAD_CREATED',
    entityType: 'Lead',
    entityId: lead.id,
    after: { referenceCode: lead.referenceCode, source: source.code, status: lead.status, duplicateFlag: lead.duplicateFlag },
  });

  // Non-blocking transactional notifications
  await dispatchNotification({
    templateCode: 'ENQUIRY_ACK_WHATSAPP',
    channel: 'WHATSAPP',
    recipient: phone,
    variables: { name: lead.fullName, ref: lead.referenceCode },
    fallbackBody: `Thank you ${lead.fullName} for contacting ASK Career Guidance. Reference: ${lead.referenceCode}.`,
  });

  return lead;
}

export function canViewAllLeads(user: AuthSessionUser): boolean {
  return (
    user.roles.includes('ADMIN') ||
    user.roles.includes('STAFF') ||
    user.permissions.includes('leads:read_all')
  );
}

export async function assertLeadAccess(user: AuthSessionUser, leadId: string) {
  const lead = await prisma.lead.findUnique({
    where: { id: leadId },
  });
  if (!lead || lead.deletedAt) {
    throw new AppError(404, 'LEAD_NOT_FOUND', 'Lead record not found.');
  }
  if (!canViewAllLeads(user) && lead.assignedToId !== user.id) {
    throw new AppError(403, 'FORBIDDEN', 'You are not authorized to access this lead.');
  }
  return lead;
}
