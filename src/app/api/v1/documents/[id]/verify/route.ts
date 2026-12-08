import { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { AppError, fail, ok } from '@/server/shared/errors';
import { requirePermission } from '@/server/modules/auth/auth.service';
import { recordAudit } from '@/server/modules/audit/audit.service';

const verifySchema = z.object({
  decision: z.enum(['APPROVED', 'CLARIFICATION_REQUESTED', 'REJECTED']),
  comments: z.string().max(500).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requirePermission('applications:verify');
    const { id } = await context.params;
    const body = await req.json();
    const { decision, comments } = verifySchema.parse(body);

    const doc = await prisma.applicationDocument.findUnique({
      where: { id },
      include: { application: true },
    });

    if (!doc || doc.deletedAt) {
      throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Document not found.');
    }

    const [updatedDoc, record] = await prisma.$transaction([
      prisma.applicationDocument.update({
        where: { id },
        data: { verificationStatus: decision },
      }),
      prisma.verificationRecord.create({
        data: {
          documentId: id,
          reviewerId: user.id,
          decision,
          comments: comments || null,
        },
      }),
    ]);

    if (decision === 'CLARIFICATION_REQUESTED' && doc.application.status !== 'DOC_CLARIFICATION') {
      await prisma.application.update({
        where: { id: doc.applicationId },
        data: { status: 'DOC_CLARIFICATION' },
      });
      await prisma.applicationStatusHistory.create({
        data: {
          applicationId: doc.applicationId,
          fromStatus: doc.application.status,
          toStatus: 'DOC_CLARIFICATION',
          changedById: user.id,
          reason: comments || `Clarification requested on ${doc.documentType}`,
        },
      });
    }

    await recordAudit({
      actorId: user.id,
      action: 'DOCUMENT_VERIFIED',
      entityType: 'ApplicationDocument',
      entityId: id,
      before: { verificationStatus: doc.verificationStatus },
      after: { verificationStatus: decision, comments },
    });

    return ok({ document: updatedDoc, verification: record });
  } catch (err) {
    return fail(err);
  }
}
