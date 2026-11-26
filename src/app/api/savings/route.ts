import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

const createGoalSchema = z.object({
  title: z.string().min(1),
  amount: z.number().positive(),
  coolingDays: z.number().int().positive().default(7),
});

export async function GET() {
  try {
    const goals = await prisma.wishlistItem.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return ok(
      goals.map((g) => ({
        id: g.id,
        title: g.title,
        targetAmount: toNumber(g.amount),
        status: g.status,
        coolingUntil: g.coolingUntil,
      })),
    );
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to fetch savings goals', 500);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createGoalSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.message, 400);

    const coolingUntil = new Date();
    coolingUntil.setDate(coolingUntil.getDate() + parsed.data.coolingDays);

    const goal = await prisma.wishlistItem.create({
      data: {
        title: parsed.data.title,
        amount: parsed.data.amount,
        coolingUntil,
      },
    });
    return ok({ ...goal, targetAmount: toNumber(goal.amount) }, 201);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to create goal', 500);
  }
}
