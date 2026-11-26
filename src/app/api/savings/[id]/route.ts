import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';

const updateGoalSchema = z.object({
  status: z.enum(['WAITING', 'PURCHASED', 'PASSED']),
});

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const body = await req.json();
    const parsed = updateGoalSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.message, 400);

    const goal = await prisma.wishlistItem.update({
      where: { id: params.id },
      data: { status: parsed.data.status },
    });
    return ok({ ...goal, targetAmount: toNumber(goal.amount) });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to update goal', 500);
  }
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  try {
    await prisma.wishlistItem.update({
      where: { id: params.id },
      data: { deletedAt: new Date() },
    });
    return ok({ deleted: params.id });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to delete goal', 500);
  }
}
