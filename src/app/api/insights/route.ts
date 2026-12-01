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

export async function GET(req: Request) {
  try {
    const userId = getUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const txs = await prisma.transaction.findMany({
      where: { deletedAt: null, date: { gte: monthStart } },
      include: { category: true },
    });

    const merchantTotals = new Map<string, number>();
    let weekendSpend = 0;
    let weekdaySpend = 0;

    for (const t of txs) {
      if (t.category?.isIncome) continue;
      const amt = toNumber(t.amount);
      const key = (t.description || 'Unknown').trim();
      merchantTotals.set(key, (merchantTotals.get(key) ?? 0) + amt);
      const day = new Date(t.date).getDay();
      if (day === 0 || day === 6) {
        weekendSpend += amt;
      } else {
        weekdaySpend += amt;
      }
    }

    const topMerchants = Array.from(merchantTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, total]) => ({ name, total }));

    return ok({
      topMerchants,
      weekendSpend,
      weekdaySpend,
    });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to compute insights', 500);
  }
}
