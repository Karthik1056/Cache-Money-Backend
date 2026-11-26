import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

const createRuleSchema = z.object({
  keyword: z.string().min(1),
  categoryId: z.string().min(1),
  autoConfirm: z.boolean().default(true),
  priority: z.number().int().default(1),
});

export async function GET() {
  try {
    const rows = await prisma.rule.findMany({
      include: { category: true },
      orderBy: { priority: 'desc' },
    });
    return ok(
      rows.map((r) => ({
        id: r.id,
        keyword: r.keyword,
        categoryId: r.categoryId,
        categoryName: r.category.name,
        autoConfirm: r.autoConfirm,
        priority: r.priority,
      })),
    );
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to fetch rules', 500);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createRuleSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.message, 400);

    const rule = await prisma.rule.create({ data: parsed.data });
    return ok(rule, 201);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to create rule', 500);
  }
}
