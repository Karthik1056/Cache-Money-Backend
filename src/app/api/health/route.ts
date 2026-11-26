import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return ok({ status: 'healthy', database: 'connected', timestamp: new Date().toISOString() });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Database connection failed', 503);
  }
}
