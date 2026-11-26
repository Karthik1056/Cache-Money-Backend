import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [transactions, accounts] = await Promise.all([
      prisma.transaction.findMany({
        where: { deletedAt: null },
        include: { category: true },
      }),
      prisma.account.findMany({
        where: { deletedAt: null },
      }),
    ]);

    let need = 0;
    let want = 0;
    let investment = 0;

    for (const t of transactions) {
      if (t.category?.isIncome) continue;
      const amt = toNumber(t.amount);
      if (t.intent === 'NEED') need += amt;
      else if (t.intent === 'INVESTMENT') investment += amt;
      else want += amt;
    }

    return ok({
      intentBreakdown: { need, want, investment, total: need + want + investment },
      accounts: accounts.map((a) => ({
        id: a.id,
        name: a.name,
        type: a.type,
        balance: toNumber(a.balance),
      })),
    });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to fetch reports', 500);
  }
}
