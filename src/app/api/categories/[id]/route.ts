import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';
import { getAuthUserId } from '@/lib/request-auth';

export const dynamic = 'force-dynamic';

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  icon: z.string().optional(),
  color: z.string().optional(),
  isIncome: z.boolean().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);
    const { id } = await params;

    const existing = await prisma.category.findFirst({ where: { id, userId, deletedAt: null } });
    if (!existing) return fail('Category not found', 404);

    const parsed = updateSchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.message, 400);

    const updated = await prisma.category.update({ where: { id }, data: parsed.data });
    return ok(updated);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to update category', 500);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);
    const { id } = await params;

    const existing = await prisma.category.findFirst({ where: { id, userId, deletedAt: null } });
    if (!existing) return fail('Category not found', 404);

    await prisma.category.update({ where: { id }, data: { deletedAt: new Date() } });
    return ok({ deleted: true });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to delete category', 500);
  }
}
