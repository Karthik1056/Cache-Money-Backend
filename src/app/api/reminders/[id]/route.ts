import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';
import { getAuthUserId } from '@/lib/request-auth';

export const dynamic = 'force-dynamic';

const updateSchema = z.object({
  active: z.boolean().optional(),
  nextBilling: z.string().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);
    const { id } = await params;

    const existing = await prisma.subscription.findFirst({ where: { id, userId, deletedAt: null } });
    if (!existing) return fail('Reminder not found', 404);

    const parsed = updateSchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.message, 400);

    const updated = await prisma.subscription.update({
      where: { id },
      data: {
        active: parsed.data.active,
        nextBilling: parsed.data.nextBilling ? new Date(parsed.data.nextBilling) : undefined,
      },
    });
    return ok({ ...updated, amount: toNumber(updated.amount) });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to update reminder', 500);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);
    const { id } = await params;

    const existing = await prisma.subscription.findFirst({ where: { id, userId, deletedAt: null } });
    if (!existing) return fail('Reminder not found', 404);

    await prisma.subscription.update({ where: { id }, data: { deletedAt: new Date() } });
    return ok({ deleted: true });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to delete reminder', 500);
  }
}
