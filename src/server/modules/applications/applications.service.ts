import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import { AppError } from '@/server/shared/errors';
import { AuthSessionUser } from '@/server/modules/auth/auth.service';
import { recordAudit } from '@/server/modules/audit/audit.service';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function getPrivateStorageDir() {
  const configured = process.env.STORAGE_DIR;
  if (configured) {
    return path.isAbsolute(configured)
      ? configured
      : path.join(process.cwd(), configured);
  }
  if (process.env.VERCEL) {
    return '/tmp/ask-private-documents';
  }
  return path.join(process.cwd(), 'storage', 'private-documents');
}

function validateMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) return false;
  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  return false;
}

export async function nextApplicationNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.application.count();
  const seq = String(count + 1).padStart(4, '0');
  const suffix = Math.floor(10 + Math.random() * 89);
  return `ASK-APP-${year}-${seq}${suffix}`;
}

export async function getOrCreateStudentApplication(studentId: string) {
  let app = await prisma.application.findFirst({
    where: { studentId, deletedAt: null },
    orderBy: { createdAt: 'desc' },
    include: {
      preferences: {
        include: {
          college: { select: { id: true, name: true, city: true, slug: true } },
          course: { select: { id: true, name: true, stream: true, degreeLevel: true } },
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
        orderBy: { uploadedAt: 'desc' },
      },
      statusHistory: {
        include: { changedBy: { select: { fullName: true } } },
        orderBy: { changedAt: 'desc' },
      },
    },
  });

  if (!app) {
    const appNo = await nextApplicationNumber();
    app = await prisma.application.create({
      data: {
        applicationNumber: appNo,
        studentId,
        status: 'DRAFT',
        currentStep: 1,
      },
      include: {
        preferences: {
          include: {
            college: { select: { id: true, name: true, city: true, slug: true } },
            course: { select: { id: true, name: true, stream: true, degreeLevel: true } },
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
          orderBy: { uploadedAt: 'desc' },
        },
        statusHistory: {
          include: { changedBy: { select: { fullName: true } } },
          orderBy: { changedAt: 'desc' },
        },
      },
    });
  }

  return app;
}

export async function storePrivateDocument(params: {
  applicationId: string;
  documentType: string;
  file: File;
  actor: AuthSessionUser;
}) {
  const { applicationId, documentType, file, actor } = params;

  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new AppError(
      400,
      'INVALID_FILE_TYPE',
      'Only PDF, JPG, and PNG files are permitted.'
    );
  }
  if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
    throw new AppError(
      400,
      'INVALID_FILE_SIZE',
      'File size must be between 1 byte and 5 MB.'
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!validateMagicBytes(buffer, file.type)) {
    throw new AppError(
      400,
      'INVALID_FILE_CONTENT',
      'File content signature does not match the declared file type.'
    );
  }

  const ext =
    file.type === 'application/pdf'
      ? 'pdf'
      : file.type === 'image/png'
      ? 'png'
      : 'jpg';
  const storageKey = `${crypto.randomUUID()}.${ext}`;
  const storageDir = getPrivateStorageDir();
  await fs.mkdir(storageDir, { recursive: true });
  await fs.writeFile(path.join(storageDir, storageKey), buffer);

  const safeName = path.basename(file.name).replace(/[^a-zA-Z0-9._-]/g, '_');

  const doc = await prisma.applicationDocument.create({
    data: {
      applicationId,
      documentType,
      originalFileName: safeName,
      storageKey,
      mimeType: file.type,
      sizeBytes: file.size,
      verificationStatus: 'PENDING',
    },
  });

  await recordAudit({
    actorId: actor.id,
    action: 'DOCUMENT_UPLOADED',
    entityType: 'ApplicationDocument',
    entityId: doc.id,
    after: { applicationId, documentType, sizeBytes: file.size },
  });

  return doc;
}
