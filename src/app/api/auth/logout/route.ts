import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';
import { hashRefreshToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const logoutSchema = z.object({
  refreshToken: z.string().min(10),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = logoutSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.message, 400);

    const tokenHash = hashRefreshToken(parsed.data.refreshToken);
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return ok({ revoked: true });
  } catch (err) {
    return fail(
      err instanceof Error ? err.message : 'Logout failed',
      500,
    );
  }
}
