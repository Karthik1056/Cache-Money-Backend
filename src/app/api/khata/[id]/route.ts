import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';
import { verifyAccessToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function getUserId(req: Request): string | null {
  const auth = req.headers.get('authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) return null;
  const payload = verifyAccessToken(token);
  return payload?.sub ?? null;
}

// ─── DELETE /api/khata/[id] ───────────────────────────────────────────────────
// Deletes an entire KhataGroup + all its entries. Creator only.
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = getUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const { id } = await params;

    const group = await prisma.khataGroup.findUnique({ where: { id } });
    if (!group) return fail('Group not found', 404);
    if (group.createdById !== userId) return fail('Forbidden', 403);

    await prisma.khataGroup.delete({ where: { id } });

    return ok({ deleted: true });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to delete group', 500);
  }
}
