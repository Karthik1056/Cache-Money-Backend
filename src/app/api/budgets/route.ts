import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

const setBudgetSchema = z.object({
  categoryId: z.string().min(1),
  amount: z.number().positive(),
  month: z.string().optional(),
});

export async function GET() {
  try {
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [budgets, transactions] = await Promise.all([
      prisma.budget.findMany({
        where: { month: currentMonth },
        include: { category: true },
      }),
      prisma.transaction.findMany({
        where: { deletedAt: null, date: { gte: monthStart } },
        include: { category: true },
      }),
    ]);

    const spentMap = new Map<string, number>();
    for (const t of transactions) {
      if (!t.category?.isIncome && t.categoryId) {
        spentMap.set(t.categoryId, (spentMap.get(t.categoryId) ?? 0) + toNumber(t.amount));
      }
    }

    return ok(
      budgets.map((b) => {
        const cap = toNumber(b.amount);
        const spent = spentMap.get(b.categoryId) ?? 0;
        return {
          id: b.id,
          month: b.month,
          categoryId: b.categoryId,
          categoryName: b.category.name,
          cap,
          spent,
          percentage: cap > 0 ? Math.min(100, Math.round((spent / cap) * 100)) : 0,
        };
      }),
    );
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to fetch budgets', 500);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = setBudgetSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.message, 400);

    const now = new Date();
    const month = parsed.data.month ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const budget = await prisma.budget.upsert({
      where: { month_categoryId: { month, categoryId: parsed.data.categoryId } },
      update: { amount: parsed.data.amount },
      create: {
        month,
        categoryId: parsed.data.categoryId,
        amount: parsed.data.amount,
      },
    });

    return ok({ ...budget, amount: toNumber(budget.amount) }, 201);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to save budget', 500);
  }
}
