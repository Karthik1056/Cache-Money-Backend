import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';
import { verifyAccessToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// ─── GET /api/users/lookup?phone=XXXXXXXXXX ───────────────────────────────────
// Returns public profile of a user by phone. Requires auth.
export async function GET(req: Request) {
  try {
    const auth = req.headers.get('authorization') ?? '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!token || !verifyAccessToken(token)) return fail('Unauthorized', 401);

    const { searchParams } = new URL(req.url);
    const phone = searchParams.get('phone')?.trim();
    if (!phone) return fail('phone query param required', 400);

    const user = await prisma.appUser.findUnique({
      where: { phone },
      select: { id: true, name: true, phone: true, avatarUrl: true },
    });

    if (!user) return fail('User not found', 404);

    return ok({ id: user.id, name: user.name, phone: user.phone, avatarUrl: user.avatarUrl });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Lookup failed', 500);
  }
}
