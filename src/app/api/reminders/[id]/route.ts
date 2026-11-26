import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';

const toggleSchema = z.object({
  active: z.boolean(),
});

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const body = await req.json();
    const parsed = toggleSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.message, 400);

    const row = await prisma.subscription.update({
      where: { id: params.id },
      data: { active: parsed.data.active },
    });
    return ok({ ...row, amount: toNumber(row.amount) });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to update reminder', 500);
  }
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  try {
    await prisma.subscription.update({
      where: { id: params.id },
      data: { deletedAt: new Date() },
    });
    return ok({ deleted: params.id });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to delete reminder', 500);
  }
}
