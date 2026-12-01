import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';
import { getAuthUserId } from '@/lib/request-auth';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);
    const { id } = await params;

    const existing = await prisma.bill.findFirst({ where: { id, userId } });
    if (!existing) return fail('Bill not found', 404);

    const updated = await prisma.bill.update({
      where: { id },
      data: { status: 'PAID', paidAt: new Date() },
    });
    return ok({ ...updated, amount: toNumber(updated.amount) });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to pay bill', 500);
  }
}
