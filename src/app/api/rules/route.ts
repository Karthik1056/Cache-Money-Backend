import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';
import { getAuthUserId } from '@/lib/request-auth';

export const dynamic = 'force-dynamic';

const createRuleSchema = z.object({
  keyword: z.string().min(1),
  categoryId: z.string().min(1),
  autoConfirm: z.boolean().default(true),
  priority: z.number().int().default(1),
});

export async function GET(req: Request) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const rows = await prisma.rule.findMany({
      where: { userId },
      orderBy: [{ priority: 'desc' }, { keyword: 'asc' }],
    });
    return ok(rows);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to fetch rules', 500);
  }
}

export async function POST(req: Request) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const parsed = createRuleSchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.message, 400);

    const rule = await prisma.rule.create({
      data: { ...parsed.data, userId },
    });
    return ok(rule, 201);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to create rule', 500);
  }
}
