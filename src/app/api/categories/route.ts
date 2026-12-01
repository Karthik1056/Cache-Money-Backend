import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';
import { getAuthUserId } from '@/lib/request-auth';
import { seedUserCategories } from '@/lib/seed-categories';

export const dynamic = 'force-dynamic';

const createCategorySchema = z.object({
  name: z.string().min(1),
  icon: z.string().optional(),
  color: z.string().optional(),
  isIncome: z.boolean().default(false),
});

export async function GET(req: Request) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    let rows = await prisma.category.findMany({
      where: { userId, deletedAt: null },
      orderBy: { name: 'asc' },
    });
    if (rows.length === 0) {
      await seedUserCategories(userId);
      rows = await prisma.category.findMany({
        where: { userId, deletedAt: null },
        orderBy: { name: 'asc' },
      });
    }
    return ok(rows);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to fetch categories', 500);
  }
}

export async function POST(req: Request) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const parsed = createCategorySchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.message, 400);

    const cat = await prisma.category.upsert({
      where: { userId_name: { userId, name: parsed.data.name } },
      update: {
        icon: parsed.data.icon,
        color: parsed.data.color,
        isIncome: parsed.data.isIncome,
        deletedAt: null,
      },
      create: { ...parsed.data, userId },
    });
    return ok(cat, 201);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to create category', 500);
  }
}
