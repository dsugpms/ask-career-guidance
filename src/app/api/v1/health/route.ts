import prisma from '@/lib/prisma';
import { ok, fail } from '@/server/shared/errors';

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return ok({
      status: 'healthy',
      service: 'ask-career-guidance-api',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return fail(err);
  }
}
