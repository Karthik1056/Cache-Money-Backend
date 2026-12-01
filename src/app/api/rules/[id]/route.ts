import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';
import { getAuthUserId } from '@/lib/request-auth';

export const dynamic = 'force-dynamic';

const updateSchema = z.object({
  keyword: z.string().min(1).optional(),
  categoryId: z.string().min(1).optional(),
  autoConfirm: z.boolean().optional(),
  priority: z.number().int().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);
    const { id } = await params;

    const existing = await prisma.rule.findFirst({ where: { id, userId } });
    if (!existing) return fail('Rule not found', 404);

    const parsed = updateSchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.message, 400);

    const updated = await prisma.rule.update({ where: { id }, data: parsed.data });
    return ok(updated);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to update rule', 500);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);
    const { id } = await params;

    const existing = await prisma.rule.findFirst({ where: { id, userId } });
    if (!existing) return fail('Rule not found', 404);

    await prisma.rule.delete({ where: { id } });
    return ok({ deleted: true });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to delete rule', 500);
  }
}
