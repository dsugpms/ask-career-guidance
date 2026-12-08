import { NextRequest } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { fail, ok } from '@/server/shared/errors';
import { evaluateCutoff } from '@/server/modules/cutoff/cutoff.service';
import { requirePermission } from '@/server/modules/auth/auth.service';

export async function GET() {
  try {
    const rules = await prisma.cutoffRule.findMany({
      where: { isPublished: true },
      orderBy: { stream: 'asc' },
    });
    return ok({ rules });
  } catch (err) {
    return fail(err);
  }
}

const evaluateSchema = z.object({
  stream: z.string().min(2),
  mathematics: z.number().min(0).max(100).optional(),
  physics: z.number().min(0).max(100).optional(),
  chemistry: z.number().min(0).max(100).optional(),
  biology: z.number().min(0).max(100).optional(),
  neetScore: z.number().min(0).max(720).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = evaluateSchema.parse(body);
    const result = await evaluateCutoff(parsed);
    return ok({ result });
  } catch (err) {
    return fail(err);
  }
}

const updateRuleSchema = z.object({
  id: z.string().uuid(),
  formulaSummary: z.string().min(5).optional(),
  disclaimer: z.string().min(10).optional(),
  effectiveDate: z.string().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    await requirePermission('scholarships:manage');
    const body = await req.json();
    const parsed = updateRuleSchema.parse(body);
    const updated = await prisma.cutoffRule.update({
      where: { id: parsed.id },
      data: {
        ...(parsed.formulaSummary ? { formulaSummary: parsed.formulaSummary } : {}),
        ...(parsed.disclaimer ? { disclaimer: parsed.disclaimer } : {}),
        ...(parsed.effectiveDate ? { effectiveDate: new Date(parsed.effectiveDate) } : {}),
      },
    });
    return ok({ rule: updated });
  } catch (err) {
    return fail(err);
  }
}
