import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';
import { getAuthUserId } from '@/lib/request-auth';

export const dynamic = 'force-dynamic';

const createTxSchema = z.object({
  amount: z.number().positive(),
  description: z.string().min(1),
  categoryId: z.string().optional().nullable(),
  fromAccountId: z.string().min(1),
  intent: z.enum(['NEED', 'WANT', 'INVESTMENT']).default('WANT'),
  date: z.string().optional(),
  notes: z.string().optional().nullable(),
});

export async function GET(req: Request) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const rows = await prisma.transaction.findMany({
      where: { userId, deletedAt: null },
      include: { category: true, fromAccount: true },
      orderBy: { date: 'desc' },
      take: 200,
    });
    return ok(
      rows.map((t) => ({
        id: t.id,
        amount: toNumber(t.amount),
        description: t.description,
        date: t.date,
        status: t.status,
        intent: t.intent,
        notes: t.notes,
        isIncome: Boolean(t.category?.isIncome),
        categoryId: t.categoryId,
        categoryName: t.category?.name ?? 'Uncategorized',
        categoryColor: t.category?.color ?? '#2F56FF',
        categoryIcon: t.category?.icon ?? 'circle-dollar-sign',
        fromAccountId: t.fromAccountId,
        accountName: t.fromAccount.name,
      })),
    );
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to fetch transactions', 500);
  }
}

export async function POST(req: Request) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const parsed = createTxSchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.message, 400);

    const { amount, description, categoryId, fromAccountId, intent, date, notes } = parsed.data;
    const category = categoryId
      ? await prisma.category.findFirst({ where: { id: categoryId, userId } })
      : null;
    const isIncome = Boolean(category?.isIncome);

    const created = await prisma.$transaction(async (db) => {
      const tx = await db.transaction.create({
        data: {
          userId,
          amount,
          description,
          categoryId: category?.id ?? null,
          fromAccountId,
          intent,
          date: date ? new Date(date) : new Date(),
          notes: notes ?? null,
        },
        include: { category: true, fromAccount: true },
      });

      await db.account.update({
        where: { id: fromAccountId },
        data: { balance: isIncome ? { increment: amount } : { decrement: amount } },
      });

      return tx;
    });

    return ok(
      {
        id: created.id,
        amount: toNumber(created.amount),
        description: created.description,
        date: created.date,
        isIncome,
      },
      201,
    );
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to create transaction', 500);
  }
}
