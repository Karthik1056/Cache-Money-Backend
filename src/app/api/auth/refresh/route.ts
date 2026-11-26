import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';
import {
  generateRefreshToken,
  hashRefreshToken,
  signAccessToken,
} from '@/lib/auth';

export const dynamic = 'force-dynamic';

const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = refreshSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.message, 400);

    const tokenHash = hashRefreshToken(parsed.data.refreshToken);
    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!stored || stored.revokedAt || stored.expiresAt <= new Date()) {
      return fail('Refresh token expired or revoked', 401);
    }

    // Rotate refresh token
    await prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    const nextRefresh = generateRefreshToken();
    await prisma.refreshToken.create({
      data: {
        tokenHash: nextRefresh.tokenHash,
        userId: stored.userId,
        expiresAt: nextRefresh.expiresAt,
      },
    });

    const { accessToken, accessExpiresAt } = signAccessToken(
      stored.user.id,
      stored.user.phone,
    );

    return ok({
      accessToken,
      refreshToken: nextRefresh.rawToken,
      accessExpiresAt,
    });
  } catch (err) {
    return fail(
      err instanceof Error ? err.message : 'Token refresh failed',
      500,
    );
  }
}
