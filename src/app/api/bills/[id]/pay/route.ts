import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';

const paySchema = z.object({
  accountId: z.string().min(1),
});

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const body = await req.json();
    const parsed = paySchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.message, 400);

    const bill = await prisma.bill.findUnique({ where: { id: params.id } });
    if (!bill) return fail('Bill not found', 404);

    const amt = toNumber(bill.amount);
    const result = await prisma.$transaction(async (db) => {
      const updated = await db.bill.update({
        where: { id: bill.id },
        data: { status: 'PAID', paidAt: new Date() },
      });
      await db.transaction.create({
        data: {
          amount: amt,
          description: `Bill Paid: ${bill.title}`,
          categoryId: bill.categoryId,
          fromAccountId: parsed.data.accountId,
          intent: 'NEED',
        },
      });
      await db.account.update({
        where: { id: parsed.data.accountId },
        data: { balance: { decrement: amt } },
      });
      return updated;
    });

    return ok({ ...result, amount: toNumber(result.amount) });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to pay bill', 500);
  }
}
