import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';
import { verifyAccessToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function getUserId(req: Request): string | null {
  const auth = req.headers.get('authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) return null;
  const payload = verifyAccessToken(token);
  return payload?.sub ?? null;
}

// ─── PATCH /api/khata/[id]/settle ────────────────────────────────────────────
// Marks a KhataEntry settled. Caller must be the group creator or the entry owner.
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = getUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const { id } = await params;

    const entry = await prisma.khataEntry.findUnique({
      where: { id },
      include: { group: { select: { createdById: true } } },
    });

    if (!entry) return fail('Entry not found', 404);

    const isCreator = entry.group.createdById === userId;
    const isOwner = entry.ownerUserId === userId;
    if (!isCreator && !isOwner) return fail('Forbidden', 403);

    if (entry.settled) return fail('Already settled', 409);

    const updated = await prisma.khataEntry.update({
      where: { id },
      data: { settled: true, settledAt: new Date() },
    });

    return ok({
      id: updated.id,
      settled: updated.settled,
      settledAt: updated.settledAt,
      amount: toNumber(updated.amount),
    });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to settle entry', 500);
  }
}
