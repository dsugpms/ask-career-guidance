import { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { AppError, fail, ok } from '@/server/shared/errors';
import { requirePermission } from '@/server/modules/auth/auth.service';
import { recordAudit } from '@/server/modules/audit/audit.service';

export async function GET() {
  try {
    const [banners, announcements, faqs, testimonials, settings] = await Promise.all([
      prisma.banner.findMany({ orderBy: { sortOrder: 'asc' } }),
      prisma.announcement.findMany({ orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }] }),
      prisma.faqItem.findMany({ orderBy: { sortOrder: 'asc' } }),
      prisma.testimonial.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.systemSetting.findMany({ orderBy: { key: 'asc' } }),
    ]);
    return ok({ banners, announcements, faqs, testimonials, settings });
  } catch (err) {
    return fail(err);
  }
}

const cmsSchema = z.object({
  entity: z.enum(['ANNOUNCEMENT', 'BANNER', 'FAQ', 'TESTIMONIAL', 'SETTING']),
  action: z.enum(['CREATE', 'UPDATE', 'DELETE']),
  id: z.string().optional(),
  title: z.string().optional(),
  subtitle: z.string().optional(),
  category: z.string().optional(),
  summary: z.string().optional(),
  content: z.string().optional(),
  isPinned: z.boolean().optional(),
  isPublished: z.boolean().optional(),
  question: z.string().optional(),
  answer: z.string().optional(),
  studentName: z.string().optional(),
  courseAndCollege: z.string().optional(),
  quote: z.string().optional(),
  batchYear: z.string().optional(),
  settingKey: z.string().optional(),
  settingValue: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await requirePermission('cms:manage');
    const body = await req.json();
    const p = cmsSchema.parse(body);

    let result: unknown = null;

    if (p.entity === 'ANNOUNCEMENT') {
      if (p.action === 'CREATE') {
        if (!p.title || !p.summary) throw new AppError(400, 'FIELDS_REQUIRED', 'Title and summary required.');
        result = await prisma.announcement.create({
          data: {
            title: p.title,
            category: p.category || 'ADMISSION_ALERT',
            summary: p.summary,
            content: p.content || p.summary,
            isPinned: p.isPinned ?? false,
            isPublished: p.isPublished ?? true,
          },
        });
      } else if (p.action === 'UPDATE' && p.id) {
        result = await prisma.announcement.update({
          where: { id: p.id },
          data: {
            ...(p.title ? { title: p.title } : {}),
            ...(p.summary ? { summary: p.summary } : {}),
            ...(p.isPinned !== undefined ? { isPinned: p.isPinned } : {}),
            ...(p.isPublished !== undefined ? { isPublished: p.isPublished } : {}),
          },
        });
      } else if (p.action === 'DELETE' && p.id) {
        result = await prisma.announcement.delete({ where: { id: p.id } });
      }
    } else if (p.entity === 'BANNER' && p.action === 'UPDATE' && p.id) {
      result = await prisma.banner.update({
        where: { id: p.id },
        data: {
          ...(p.title ? { title: p.title } : {}),
          ...(p.subtitle ? { subtitle: p.subtitle } : {}),
        },
      });
    } else if (p.entity === 'FAQ') {
      if (p.action === 'CREATE') {
        if (!p.question || !p.answer) throw new AppError(400, 'FIELDS_REQUIRED', 'Question and answer required.');
        result = await prisma.faqItem.create({
          data: {
            category: p.category || 'General',
            question: p.question,
            answer: p.answer,
          },
        });
      } else if (p.action === 'DELETE' && p.id) {
        result = await prisma.faqItem.delete({ where: { id: p.id } });
      }
    } else if (p.entity === 'TESTIMONIAL') {
      if (p.action === 'CREATE') {
        if (!p.studentName || !p.quote) throw new AppError(400, 'FIELDS_REQUIRED', 'Name and quote required.');
        result = await prisma.testimonial.create({
          data: {
            studentName: p.studentName,
            courseAndCollege: p.courseAndCollege || 'ASK Alumni',
            quote: p.quote,
            batchYear: p.batchYear || '2025 Batch',
          },
        });
      } else if (p.action === 'DELETE' && p.id) {
        result = await prisma.testimonial.delete({ where: { id: p.id } });
      }
    } else if (p.entity === 'SETTING' && p.settingKey && p.settingValue !== undefined) {
      result = await prisma.systemSetting.upsert({
        where: { key: p.settingKey },
        update: { value: p.settingValue },
        create: { key: p.settingKey, value: p.settingValue },
      });
    }

    await recordAudit({
      actorId: user.id,
      action: `CMS_${p.entity}_${p.action}`,
      entityType: p.entity,
      entityId: p.id ?? p.settingKey ?? 'new',
    });

    return ok({ result });
  } catch (err) {
    return fail(err);
  }
}
