import prisma from '@/lib/prisma';
import { AppError } from '@/server/shared/errors';

export interface CutoffEvaluationInput {
  stream: string;
  mathematics?: number;
  physics?: number;
  chemistry?: number;
  biology?: number;
  neetScore?: number;
}

export async function evaluateCutoff(input: CutoffEvaluationInput) {
  const rule = await prisma.cutoffRule.findFirst({
    where: { stream: input.stream, isPublished: true },
    orderBy: { effectiveDate: 'desc' },
  });

  if (!rule) {
    throw new AppError(404, 'CUTOFF_RULE_NOT_FOUND', 'No published cutoff rule found for this stream.');
  }

  const weights = JSON.parse(rule.weightsJson) as Record<string, number>;
  const bands = JSON.parse(rule.bandsJson) as Array<{
    min: number;
    max: number;
    band: string;
  }>;

  let score = 0;
  for (const [subject, weight] of Object.entries(weights)) {
    const val = (input as unknown as Record<string, number | undefined>)[subject] ?? 0;
    const maxSubject = subject === 'neetScore' ? 720 : 100;
    if (val < 0 || val > maxSubject) {
      throw new AppError(400, 'INVALID_MARKS', `Invalid marks for ${subject}. Must be between 0 and ${maxSubject}.`);
    }
    score += val * weight;
  }

  const roundedScore = Math.round(score * 100) / 100;
  const matchedBand =
    bands.find((b) => roundedScore >= b.min && roundedScore <= b.max) ??
    bands[bands.length - 1];

  return {
    stream: rule.stream,
    title: rule.title,
    score: roundedScore,
    maxScore: rule.maxScore,
    formulaSummary: rule.formulaSummary,
    guidanceBand: matchedBand?.band ?? 'Consult an ASK academic advisor for personalised mapping.',
    effectiveDate: rule.effectiveDate,
    disclaimer: rule.disclaimer,
  };
}
