import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';
import { getAuthUserId } from '@/lib/request-auth';

export const dynamic = 'force-dynamic';

const setBudgetSchema = z.object({
  categoryId: z.string().min(1),
  amount: z.number().positive(),
  month: z.string().optional(),
  accountId: z.string().optional().nullable(),
  rollover: z.boolean().default(false),
});

export async function GET(req: Request) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const now = new Date();
    const url = new URL(req.url);
    const currentMonth =
      url.searchParams.get('month') ||
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [budgets, transactions] = await Promise.all([
      prisma.budget.findMany({
        where: { userId, month: currentMonth },
        include: { category: true },
      }),
      prisma.transaction.findMany({
        where: { userId, deletedAt: null, date: { gte: monthStart } },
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
          accountId: b.accountId === 'ALL' ? null : b.accountId,
          rollover: b.rollover,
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
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const parsed = setBudgetSchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.message, 400);

    const now = new Date();
    const month =
      parsed.data.month ??
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const accountId = parsed.data.accountId?.trim() || 'ALL';

    const budget = await prisma.budget.upsert({
      where: {
        userId_month_categoryId_accountId: {
          userId,
          month,
          categoryId: parsed.data.categoryId,
          accountId,
        },
      },
      update: { amount: parsed.data.amount, rollover: parsed.data.rollover },
      create: {
        userId,
        month,
        categoryId: parsed.data.categoryId,
        accountId,
        amount: parsed.data.amount,
        rollover: parsed.data.rollover,
      },
    });

    return ok({ ...budget, amount: toNumber(budget.amount) }, 201);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to save budget', 500);
  }
}
