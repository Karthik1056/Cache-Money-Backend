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

function currentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

const targetsSchema = z.object({
  accountId: z.string().optional().nullable(),
  month: z.string().optional(),
  salaryTarget: z.number().min(0),
  overallExpenseLimit: z.number().min(0),
});

export async function GET(req: Request) {
  try {
    const userId = getUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const url = new URL(req.url);
    const month = url.searchParams.get('month') || currentMonthKey();

    const rows = await prisma.monthlyTarget.findMany({
      where: { userId, month },
      select: {
        accountId: true,
        month: true,
        salaryTarget: true,
        expenseLimit: true,
      },
    });

    const globalRow = rows.find((r) => r.accountId === 'ALL');
    return ok({
      month,
      salaryTarget: globalRow?.salaryTarget ?? 0,
      overallExpenseLimit: globalRow?.expenseLimit ?? 0,
      accounts: rows
        .filter((r) => r.accountId !== 'ALL')
        .map((r) => ({
          id: r.accountId,
          salaryTarget: r.salaryTarget,
          overallExpenseLimit: r.expenseLimit,
        })),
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

    const accountId = parsed.data.accountId?.trim() || 'ALL';
    const month = parsed.data.month?.trim() || currentMonthKey();

    const saved = await prisma.monthlyTarget.upsert({
      where: {
        userId_accountId_month: { userId, accountId, month },
      },
      update: {
        salaryTarget: parsed.data.salaryTarget,
        expenseLimit: parsed.data.overallExpenseLimit,
      },
      create: {
        userId,
        accountId,
        month,
        salaryTarget: parsed.data.salaryTarget,
        expenseLimit: parsed.data.overallExpenseLimit,
      },
      select: {
        accountId: true,
        month: true,
        salaryTarget: true,
        expenseLimit: true,
      },
    });

    return ok({
      id: saved.accountId,
      month: saved.month,
      salaryTarget: saved.salaryTarget,
      overallExpenseLimit: saved.expenseLimit,
    });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to update targets', 500);
  }
}
