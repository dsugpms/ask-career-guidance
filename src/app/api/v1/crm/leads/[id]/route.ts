import { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { AppError, fail, ok } from '@/server/shared/errors';
import { requireAuth } from '@/server/modules/auth/auth.service';
import { assertLeadAccess, canViewAllLeads } from '@/server/modules/crm/crm.service';
import { recordAudit } from '@/server/modules/audit/audit.service';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    await assertLeadAccess(user, id);

    const lead = await prisma.lead.findUnique({
      where: { id },
      include: {
        source: true,
        assignedTo: { select: { id: true, fullName: true, email: true } },
        notes: {
          include: { author: { select: { fullName: true } } },
          orderBy: { createdAt: 'desc' },
        },
        followUps: {
          include: { counsellor: { select: { fullName: true } } },
          orderBy: { scheduledAt: 'desc' },
        },
        interactions: {
          include: { user: { select: { fullName: true } } },
          orderBy: { interactedAt: 'desc' },
        },
        appointments: { orderBy: { scheduledFor: 'desc' } },
      },
    });

    return ok({ lead });
  } catch (err) {
    return fail(err);
  }
}

const patchLeadSchema = z.object({
  action: z.enum([
    'UPDATE_STATUS',
    'ASSIGN',
    'ADD_NOTE',
    'ADD_FOLLOWUP',
    'COMPLETE_FOLLOWUP',
    'RESOLVE_DUPLICATE',
    'UPDATE_COUNSELLING_PROFILE',
  ]),
  status: z.string().optional(),
  priority: z.enum(['HIGH', 'NORMAL', 'LOW']).optional(),
  assignedToId: z.string().uuid().optional().nullable(),
  noteContent: z.string().min(2).optional(),
  scheduledAt: z.string().optional(),
  mode: z.enum(['CALL', 'WHATSAPP', 'IN_PERSON', 'EMAIL']).optional(),
  followUpId: z.string().uuid().optional(),
  outcome: z.string().optional(),
  interestedStream: z.string().optional(),
  interestedCourse: z.string().optional(),
  preferredCollege: z.string().optional(),
  preferredLocation: z.string().optional(),
  academicSummary: z.string().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const existing = await assertLeadAccess(user, id);

    const body = await req.json();
    const parsed = patchLeadSchema.parse(body);

    if (parsed.action === 'ASSIGN') {
      if (!canViewAllLeads(user) && !user.permissions.includes('leads:assign')) {
        throw new AppError(403, 'FORBIDDEN', 'Only managers or administrators can reassign leads.');
      }
      const updated = await prisma.lead.update({
        where: { id },
        data: {
          assignedToId: parsed.assignedToId ?? null,
          status: existing.status === 'NEW' && parsed.assignedToId ? 'ASSIGNED' : existing.status,
        },
      });
      await recordAudit({
        actorId: user.id,
        action: 'LEAD_ASSIGNED',
        entityType: 'Lead',
        entityId: id,
        before: { assignedToId: existing.assignedToId },
        after: { assignedToId: updated.assignedToId },
      });
      return ok({ lead: updated });
    }

    if (parsed.action === 'UPDATE_STATUS') {
      if (!parsed.status) {
        throw new AppError(400, 'STATUS_REQUIRED', 'New lead status is required.');
      }
      const updated = await prisma.lead.update({
        where: { id },
        data: {
          status: parsed.status,
          ...(parsed.priority ? { priority: parsed.priority } : {}),
          lastContactedAt:
            parsed.status === 'CONTACTED' || parsed.status === 'COUNSELLING'
              ? new Date()
              : existing.lastContactedAt,
        },
      });
      await prisma.interactionRecord.create({
        data: {
          leadId: id,
          userId: user.id,
          channel: 'CALL',
          summary: `Lead status updated from ${existing.status} to ${parsed.status}`,
          outcome: parsed.outcome ?? null,
        },
      });
      await recordAudit({
        actorId: user.id,
        action: 'LEAD_STATUS_UPDATED',
        entityType: 'Lead',
        entityId: id,
        before: { status: existing.status },
        after: { status: updated.status },
      });
      return ok({ lead: updated });
    }

    if (parsed.action === 'ADD_NOTE') {
      if (!parsed.noteContent) {
        throw new AppError(400, 'NOTE_REQUIRED', 'Note content cannot be empty.');
      }
      const note = await prisma.leadNote.create({
        data: {
          leadId: id,
          authorId: user.id,
          content: parsed.noteContent.trim(),
        },
        include: { author: { select: { fullName: true } } },
      });
      return ok({ note }, 201);
    }

    if (parsed.action === 'ADD_FOLLOWUP') {
      if (!parsed.scheduledAt) {
        throw new AppError(400, 'DATE_REQUIRED', 'Follow-up date & time is required.');
      }
      const scheduledAt = new Date(parsed.scheduledAt);
      const followUp = await prisma.followUp.create({
        data: {
          leadId: id,
          counsellorId: user.id,
          scheduledAt,
          mode: parsed.mode ?? 'CALL',
          notes: parsed.noteContent ?? null,
        },
      });
      await prisma.lead.update({
        where: { id },
        data: { nextFollowUpAt: scheduledAt },
      });
      return ok({ followUp }, 201);
    }

    if (parsed.action === 'COMPLETE_FOLLOWUP') {
      if (!parsed.followUpId) {
        throw new AppError(400, 'FOLLOWUP_ID_REQUIRED', 'Follow-up ID is required.');
      }
      const followUp = await prisma.followUp.update({
        where: { id: parsed.followUpId },
        data: {
          status: 'COMPLETED',
          outcome: parsed.outcome ?? 'Completed',
          notes: parsed.noteContent ?? undefined,
          completedAt: new Date(),
        },
      });
      await prisma.lead.update({
        where: { id },
        data: { lastContactedAt: new Date() },
      });
      return ok({ followUp });
    }

    if (parsed.action === 'RESOLVE_DUPLICATE') {
      const updated = await prisma.lead.update({
        where: { id },
        data: { duplicateFlag: false },
      });
      await recordAudit({
        actorId: user.id,
        action: 'LEAD_DUPLICATE_RESOLVED',
        entityType: 'Lead',
        entityId: id,
      });
      return ok({ lead: updated });
    }

    if (parsed.action === 'UPDATE_COUNSELLING_PROFILE') {
      const updated = await prisma.lead.update({
        where: { id },
        data: {
          interestedStream: parsed.interestedStream ?? existing.interestedStream,
          interestedCourse: parsed.interestedCourse ?? existing.interestedCourse,
          preferredCollege: parsed.preferredCollege ?? existing.preferredCollege,
          preferredLocation: parsed.preferredLocation ?? existing.preferredLocation,
          academicSummary: parsed.academicSummary ?? existing.academicSummary,
        },
      });
      return ok({ lead: updated });
    }

    throw new AppError(400, 'UNSUPPORTED_ACTION', 'Unsupported action.');
  } catch (err) {
    return fail(err);
  }
}
