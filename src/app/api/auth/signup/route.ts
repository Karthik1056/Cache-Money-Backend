import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';
import {
  generateRefreshToken,
  hashPassword,
  signAccessToken,
} from '@/lib/auth';
import { seedUserCategories } from '@/lib/seed-categories';

export const dynamic = 'force-dynamic';

const signupSchema = z.object({
  phone: z.string().min(10),
  name: z.string().min(1),
  password: z.string().min(4),
  pin: z.string().length(4).optional(),
  avatarUrl: z.string().nullable().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.message, 400);

    const phone = parsed.data.phone.trim();
    const existing = await prisma.appUser.findUnique({ where: { phone } });
    if (existing) {
      return fail('Account already exists for this phone number', 409);
    }

    const user = await prisma.appUser.create({
      data: {
        phone,
        name: parsed.data.name.trim(),
        passwordHash: hashPassword(parsed.data.password),
        pin: parsed.data.pin ?? '1234',
        avatarUrl: parsed.data.avatarUrl ?? null,
      },
    });

    // Backfill any KhataEntries where friendPhone matches this new user's phone.
    await prisma.khataEntry.updateMany({
      where: { friendPhone: phone, ownerUserId: null },
      data: { ownerUserId: user.id },
    });
    await seedUserCategories(user.id);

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

    return ok(
      {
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
      },
      201,
    );
  } catch (err) {
    return fail(
      err instanceof Error ? err.message : 'Signup failed',
      500,
    );
  }
}
