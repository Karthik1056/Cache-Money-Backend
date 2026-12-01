import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';
import { getAuthUserId } from '@/lib/request-auth';

export const dynamic = 'force-dynamic';

const createAccountSchema = z.object({
  name: z.string().min(1),
  type: z.enum(['ASSET', 'LIABILITY', 'INCOME', 'EXPENSE']).default('ASSET'),
  balance: z.number().default(0),
  currency: z.string().default('INR'),
  color: z.string().optional(),
});

export async function GET(req: Request) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const rows = await prisma.account.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });
    return ok(
      rows.map((a) => ({
        id: a.id,
        name: a.name,
        type: a.type,
        balance: toNumber(a.balance),
        currency: a.currency,
        color: a.color ?? '#2F56FF',
      })),
    );
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to fetch accounts', 500);
  }
}

export async function POST(req: Request) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const body = await req.json();
    const parsed = createAccountSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.message, 400);

    const acc = await prisma.account.upsert({
      where: { userId_name: { userId, name: parsed.data.name } },
      update: {
        type: parsed.data.type,
        balance: parsed.data.balance,
        currency: parsed.data.currency,
        color: parsed.data.color,
        deletedAt: null,
      },
      create: { ...parsed.data, userId },
    });
    return ok({ ...acc, balance: toNumber(acc.balance) }, 201);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to create account', 500);
  }
}
