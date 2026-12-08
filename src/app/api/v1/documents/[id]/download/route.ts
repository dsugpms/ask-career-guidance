import fs from 'fs/promises';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { AppError, fail } from '@/server/shared/errors';
import { requireAuth } from '@/server/modules/auth/auth.service';
import { getPrivateStorageDir } from '@/server/modules/applications/applications.service';
import { recordAudit } from '@/server/modules/audit/audit.service';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;

    const doc = await prisma.applicationDocument.findUnique({
      where: { id },
      include: {
        application: {
          include: { student: true },
        },
      },
    });

    if (!doc || doc.deletedAt) {
      throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Document not found.');
    }

    const isOwner = doc.application.student.userId === user.id;
    const isVerifier =
      user.roles.includes('ADMIN') ||
      user.roles.includes('STAFF') ||
      user.permissions.includes('applications:verify');

    if (!isOwner && !isVerifier) {
      throw new AppError(403, 'FORBIDDEN', 'Access denied to private student document.');
    }

    const filePath = path.join(getPrivateStorageDir(), doc.storageKey);
    const buffer = await fs.readFile(filePath).catch(() => null);
    if (!buffer) {
      throw new AppError(404, 'FILE_MISSING', 'Document file could not be located in private storage.');
    }

    await recordAudit({
      actorId: user.id,
      action: 'DOCUMENT_ACCESSED',
      entityType: 'ApplicationDocument',
      entityId: doc.id,
    });

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': doc.mimeType,
        'Content-Disposition': `inline; filename="${doc.originalFileName}"`,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    return fail(err);
  }
}
