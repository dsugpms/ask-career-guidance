import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { AppError, fail, ok } from '@/server/shared/errors';
import { enforceRateLimit } from '@/server/shared/rate-limit';
import { requireAuth } from '@/server/modules/auth/auth.service';
import { storePrivateDocument } from '@/server/modules/applications/applications.service';

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    enforceRateLimit(`upload:${user.id}`, 20, 60_000);

    const formData = await req.formData();
    const applicationId = String(formData.get('applicationId') || '');
    const documentType = String(formData.get('documentType') || '');
    const file = formData.get('file');

    if (!applicationId || !documentType || !(file instanceof File)) {
      throw new AppError(400, 'MISSING_UPLOAD_FIELDS', 'Application ID, document type, and file are required.');
    }

    const app = await prisma.application.findUnique({
      where: { id: applicationId },
      include: { student: true },
    });

    if (!app || app.deletedAt) {
      throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Application not found.');
    }

    const isOwner = app.student.userId === user.id;
    const isStaff = user.roles.includes('ADMIN') || user.roles.includes('STAFF');
    if (!isOwner && !isStaff) {
      throw new AppError(403, 'FORBIDDEN', 'You cannot upload documents to this application.');
    }

    const document = await storePrivateDocument({
      applicationId,
      documentType,
      file,
      actor: user,
    });

    return ok({ document }, 201);
  } catch (err) {
    return fail(err);
  }
}
