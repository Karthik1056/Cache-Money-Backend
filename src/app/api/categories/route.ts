import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

const createCategorySchema = z.object({
  name: z.string().min(1),
  icon: z.string().default('circle-dollar-sign'),
  color: z.string().default('#2F56FF'),
  isIncome: z.boolean().default(false),
});

export async function GET() {
  try {
    const rows = await prisma.category.findMany({
      where: { deletedAt: null },
      orderBy: { name: 'asc' },
    });
    return ok(rows);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to fetch categories', 500);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createCategorySchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.message, 400);

    const cat = await prisma.category.create({ data: parsed.data });
    return ok(cat, 201);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to create category', 500);
  }
}
