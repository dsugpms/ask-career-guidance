import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { AppError, fail, ok } from '@/server/shared/errors';
import { requirePermission } from '@/server/modules/auth/auth.service';
import { recordAudit } from '@/server/modules/audit/audit.service';
import { getFounderProfile } from '@/server/modules/cms/founder.service';

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

function hasValidImageMagicBytes(buf: Buffer, mime: string): boolean {
  if (buf.length < 12) return false;
  if (mime === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === 'image/webp') {
    return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}

export async function GET() {
  try {
    const founder = await getFounderProfile();
    return ok({ founder });
  } catch (err) {
    return fail(err);
  }
}

const updateFounderSchema = z.object({
  sectionHeading: z.string().min(3).max(120),
  name: z.string().min(2).max(100),
  designation: z.string().min(2).max(120),
  experienceYears: z.number().int().min(0).max(100),
  admissionsCount: z.number().int().min(0).max(10000000),
  bio: z.string().min(20).max(4000),
  tagline: z.string().min(5).max(200),
});

export async function PATCH(req: NextRequest) {
  try {
    const user = await requirePermission('cms:manage');
    const body = await req.json();
    const parsed = updateFounderSchema.parse(body);

    const entries: Array<[string, string, string]> = [
      ['FOUNDER_SECTION_HEADING', parsed.sectionHeading.trim(), 'About Us founder section heading'],
      ['FOUNDER_NAME', parsed.name.trim(), 'Founder full name'],
      ['FOUNDER_DESIGNATION', parsed.designation.trim(), 'Founder title/designation'],
      ['FOUNDER_EXPERIENCE_YEARS', String(parsed.experienceYears), 'Years of experience counter'],
      ['FOUNDER_ADMISSIONS_COUNT', String(parsed.admissionsCount), 'Successful student admissions counter'],
      ['FOUNDER_BIO', parsed.bio.trim(), 'Founder biography paragraphs'],
      ['FOUNDER_TAGLINE', parsed.tagline.trim(), 'Founder leadership motto'],
    ];

    for (const [key, value, description] of entries) {
      await prisma.systemSetting.upsert({
        where: { key },
        update: { value, description },
        create: { key, value, description },
      });
    }

    await recordAudit({
      actorId: user.id,
      action: 'FOUNDER_PROFILE_UPDATED',
      entityType: 'SystemSetting',
      entityId: 'FOUNDER_PROFILE',
      after: {
        name: parsed.name,
        designation: parsed.designation,
        experienceYears: parsed.experienceYears,
        admissionsCount: parsed.admissionsCount,
      },
    });

    const founder = await getFounderProfile();
    return ok({ founder });
  } catch (err) {
    return fail(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermission('cms:manage');
    const formData = await req.formData();
    const file = formData.get('photo');

    if (!(file instanceof File)) {
      throw new AppError(400, 'PHOTO_REQUIRED', 'Please choose an image file to upload.');
    }
    if (!ALLOWED_IMAGE_MIME.has(file.type)) {
      throw new AppError(400, 'INVALID_IMAGE_TYPE', 'Only JPG, PNG, or WebP images are supported.');
    }
    if (file.size <= 0 || file.size > MAX_PHOTO_BYTES) {
      throw new AppError(400, 'INVALID_IMAGE_SIZE', 'Photo size must be under 5 MB.');
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!hasValidImageMagicBytes(buffer, file.type)) {
      throw new AppError(400, 'INVALID_IMAGE_CONTENT', 'Uploaded file signature does not match an image.');
    }

    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const fileName = `founder-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    let photoUrl = `/uploads/${fileName}`;
    try {
      const targetDir = path.join(process.cwd(), 'public', 'uploads');
      await fs.mkdir(targetDir, { recursive: true });
      await fs.writeFile(path.join(targetDir, fileName), buffer);
    } catch {
      // Serverless read-only filesystem fallback (data URL for small verified images)
      photoUrl = `data:${file.type};base64,${buffer.toString('base64')}`;
    }
    await prisma.systemSetting.upsert({
      where: { key: 'FOUNDER_PHOTO_URL' },
      update: { value: photoUrl },
      create: {
        key: 'FOUNDER_PHOTO_URL',
        value: photoUrl,
        description: 'Uploaded founder photograph URL',
      },
    });

    await recordAudit({
      actorId: user.id,
      action: 'FOUNDER_PHOTO_UPLOADED',
      entityType: 'SystemSetting',
      entityId: 'FOUNDER_PHOTO_URL',
      after: { photoUrl },
    });

    const founder = await getFounderProfile();
    return ok({ founder });
  } catch (err) {
    return fail(err);
  }
}
