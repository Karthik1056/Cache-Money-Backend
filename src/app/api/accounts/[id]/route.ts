import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';
import { getAuthUserId } from '@/lib/request-auth';

export const dynamic = 'force-dynamic';

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  type: z.enum(['ASSET', 'LIABILITY', 'INCOME', 'EXPENSE']).optional(),
  balance: z.number().optional(),
  color: z.string().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);
    const { id } = await params;

    const existing = await prisma.account.findFirst({ where: { id, userId, deletedAt: null } });
    if (!existing) return fail('Account not found', 404);

    const parsed = updateSchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.message, 400);

    const updated = await prisma.account.update({ where: { id }, data: parsed.data });
    return ok({ ...updated, balance: toNumber(updated.balance) });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to update account', 500);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);
    const { id } = await params;

    const existing = await prisma.account.findFirst({ where: { id, userId, deletedAt: null } });
    if (!existing) return fail('Account not found', 404);

    await prisma.account.update({ where: { id }, data: { deletedAt: new Date() } });
    return ok({ deleted: true });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to delete account', 500);
  }
}
