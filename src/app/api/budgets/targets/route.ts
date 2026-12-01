import { z } from 'zod';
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

const targetsSchema = z.object({
  accountId: z.string().optional().nullable(),
  salaryTarget: z.number().min(0),
  overallExpenseLimit: z.number().min(0),
});

export async function GET(req: Request) {
  try {
    const userId = getUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const [user, accounts] = await Promise.all([
      prisma.appUser.findUnique({
        where: { id: userId },
        select: { salaryTarget: true, overallExpenseLimit: true },
      }),
      prisma.account.findMany({
        where: { deletedAt: null },
        select: { id: true, salaryTarget: true, overallExpenseLimit: true },
      }),
    ]);
    if (!user) return fail('User not found', 404);

    return ok({
      salaryTarget: user.salaryTarget,
      overallExpenseLimit: user.overallExpenseLimit,
      accounts,
    });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to fetch targets', 500);
  }
}

export async function POST(req: Request) {
  try {
    const userId = getUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const body = await req.json();
    const parsed = targetsSchema.safeParse(body);
    if (!parsed.success) return fail('Invalid targets payload', 400);

    if (parsed.data.accountId) {
      const updated = await prisma.account.update({
        where: { id: parsed.data.accountId },
        data: {
          salaryTarget: parsed.data.salaryTarget,
          overallExpenseLimit: parsed.data.overallExpenseLimit,
        },
        select: { id: true, salaryTarget: true, overallExpenseLimit: true },
      });
      return ok(updated);
    }

    const updated = await prisma.appUser.update({
      where: { id: userId },
      data: {
        salaryTarget: parsed.data.salaryTarget,
        overallExpenseLimit: parsed.data.overallExpenseLimit,
      },
      select: { salaryTarget: true, overallExpenseLimit: true },
    });

    return ok(updated);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to update targets', 500);
  }
}
