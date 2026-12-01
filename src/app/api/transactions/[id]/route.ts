import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';
import { getAuthUserId } from '@/lib/request-auth';

export const dynamic = 'force-dynamic';

const updateSchema = z.object({
  amount: z.number().positive().optional(),
  description: z.string().min(1).optional(),
  categoryId: z.string().optional().nullable(),
  fromAccountId: z.string().optional(),
  intent: z.enum(['NEED', 'WANT', 'INVESTMENT']).optional(),
  date: z.string().optional(),
  notes: z.string().optional().nullable(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);
    const { id } = await params;

    const existing = await prisma.transaction.findFirst({
      where: { id, userId, deletedAt: null },
      include: { category: true },
    });
    if (!existing) return fail('Transaction not found', 404);

    const parsed = updateSchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.message, 400);

    const nextAmount = parsed.data.amount ?? toNumber(existing.amount);
    const nextCat = parsed.data.categoryId
      ? await prisma.category.findFirst({ where: { id: parsed.data.categoryId, userId } })
      : existing.category;
    const oldSigned = (existing.category?.isIncome ? 1 : -1) * toNumber(existing.amount);
    const newSigned = (nextCat?.isIncome ? 1 : -1) * nextAmount;

    const updated = await prisma.$transaction(async (db) => {
      if (parsed.data.fromAccountId && parsed.data.fromAccountId !== existing.fromAccountId) {
        await db.account.update({
          where: { id: existing.fromAccountId },
          data: { balance: { increment: -oldSigned } },
        });
        await db.account.update({
          where: { id: parsed.data.fromAccountId },
          data: { balance: { increment: newSigned } },
        });
      } else {
        const diff = newSigned - oldSigned;
        if (diff !== 0) {
          await db.account.update({
            where: { id: existing.fromAccountId },
            data: { balance: { increment: diff } },
          });
        }
      }

      return db.transaction.update({
        where: { id },
        data: {
          amount: parsed.data.amount,
          description: parsed.data.description,
          categoryId: parsed.data.categoryId !== undefined ? parsed.data.categoryId : undefined,
          fromAccountId: parsed.data.fromAccountId,
          intent: parsed.data.intent,
          date: parsed.data.date ? new Date(parsed.data.date) : undefined,
          notes: parsed.data.notes,
        },
      });
    });

    return ok({ ...updated, amount: toNumber(updated.amount) });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to update transaction', 500);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);
    const { id } = await params;

    const existing = await prisma.transaction.findFirst({
      where: { id, userId, deletedAt: null },
      include: { category: true },
    });
    if (!existing) return fail('Transaction not found', 404);

    const reverseDelta = (existing.category?.isIncome ? -1 : 1) * toNumber(existing.amount);
    await prisma.$transaction(async (db) => {
      await db.transaction.update({ where: { id }, data: { deletedAt: new Date() } });
      await db.account.update({
        where: { id: existing.fromAccountId },
        data: { balance: { increment: reverseDelta } },
      });
    });

    return ok({ deleted: true });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to delete transaction', 500);
  }
}
