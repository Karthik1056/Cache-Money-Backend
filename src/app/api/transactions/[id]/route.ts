import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  try {
    const existing = await prisma.transaction.findUnique({
      where: { id: params.id },
      include: { category: true },
    });
    if (!existing || existing.deletedAt) return fail('Transaction not found', 404);

    const amt = toNumber(existing.amount);
    const isIncome = Boolean(existing.category?.isIncome);

    await prisma.$transaction([
      prisma.transaction.update({
        where: { id: params.id },
        data: { deletedAt: new Date() },
      }),
      prisma.account.update({
        where: { id: existing.fromAccountId },
        data: { balance: isIncome ? { decrement: amt } : { increment: amt } },
      }),
    ]);

    return ok({ deleted: params.id });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to delete transaction', 500);
  }
}
