import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';
import { getAuthUserId } from '@/lib/request-auth';

export const dynamic = 'force-dynamic';

const patchEntrySchema = z.object({
  amount: z.number().positive().optional(),
  notes: z.string().optional().nullable(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);
    const { id } = await params;

    const entry = await prisma.khataEntry.findUnique({
      where: { id },
      include: { group: true },
    });
    if (!entry) return fail('Khata entry not found', 404);
    if (entry.ownerUserId !== userId && entry.group.createdById !== userId) {
      return fail('Forbidden', 403);
    }

    const parsed = patchEntrySchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.message, 400);

    const updated = await prisma.khataEntry.update({
      where: { id },
      data: {
        amount: parsed.data.amount,
        notes: parsed.data.notes,
      },
    });
    return ok({ ...updated, amount: toNumber(updated.amount) });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to update khata entry', 500);
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);
    const { id } = await params;

    const entry = await prisma.khataEntry.findUnique({
      where: { id },
      include: { group: true },
    });
    if (entry) {
      if (entry.ownerUserId !== userId && entry.group.createdById !== userId) {
        return fail('Forbidden', 403);
      }
      await prisma.khataEntry.delete({ where: { id } });
      return ok({ deleted: true });
    }

    const group = await prisma.khataGroup.findUnique({ where: { id } });
    if (!group) return fail('Group or entry not found', 404);
    if (group.createdById !== userId) return fail('Forbidden', 403);

    await prisma.khataGroup.delete({ where: { id } });
    return ok({ deleted: true });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to delete khata', 500);
  }
}
