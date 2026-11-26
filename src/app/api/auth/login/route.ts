import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';
import {
  generateRefreshToken,
  signAccessToken,
  verifyPassword,
} from '@/lib/auth';

export const dynamic = 'force-dynamic';

const loginSchema = z.object({
  phone: z.string().min(10),
  password: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.message, 400);

    const phone = parsed.data.phone.trim();
    const user = await prisma.appUser.findUnique({ where: { phone } });
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return fail('Invalid phone number or password', 401);
    }

    const { accessToken, accessExpiresAt } = signAccessToken(
      user.id,
      user.phone,
    );
    const refresh = generateRefreshToken();
    await prisma.refreshToken.create({
      data: {
        tokenHash: refresh.tokenHash,
        userId: user.id,
        expiresAt: refresh.expiresAt,
      },
    });

    return ok({
      user: {
        id: user.id,
        phone: user.phone,
        name: user.name,
        pin: user.pin,
        avatarUrl: user.avatarUrl,
      },
      accessToken,
      refreshToken: refresh.rawToken,
      accessExpiresAt,
    });
  } catch (err) {
    return fail(
      err instanceof Error ? err.message : 'Login failed',
      500,
    );
  }
}
