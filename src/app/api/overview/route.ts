import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const [accounts, transactions, budgets, goals, reminders, unreadCount] = await Promise.all([
      prisma.account.findMany({ where: { deletedAt: null } }),
      prisma.transaction.findMany({
        where: { deletedAt: null, date: { gte: monthStart } },
        include: { category: true, fromAccount: true },
        orderBy: { date: 'desc' },
      }),
      prisma.budget.findMany({
        where: { month: currentMonth },
        include: { category: true },
      }),
      prisma.wishlistItem.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.subscription.findMany({
        where: { deletedAt: null, active: true },
        orderBy: { nextBilling: 'asc' },
        take: 5,
      }),
      prisma.notification.count({ where: { read: false } }),
    ]);

    let totalIncome = 0;
    let totalExpense = 0;
    const spentByCat = new Map<string, number>();

    for (const tx of transactions) {
      const amt = toNumber(tx.amount);
      if (tx.category?.isIncome) {
        totalIncome += amt;
      } else {
        totalExpense += amt;
        if (tx.categoryId) {
          spentByCat.set(tx.categoryId, (spentByCat.get(tx.categoryId) ?? 0) + amt);
        }
      }
    }

    const netBalance = accounts
      .filter((a) => a.type === 'ASSET')
      .reduce((sum, a) => sum + toNumber(a.balance), 0);

    const budgetMeters = budgets.map((b) => {
      const cap = toNumber(b.amount);
      const spent = spentByCat.get(b.categoryId) ?? 0;
      return {
        id: b.id,
        categoryId: b.categoryId,
        name: b.category.name,
        color: b.category.color ?? '#2F56FF',
        icon: b.category.icon ?? 'circle-dollar-sign',
        spent,
        cap,
        percentage: cap > 0 ? Math.min(100, Math.round((spent / cap) * 100)) : 0,
      };
    });

    return ok({
      month: currentMonth,
      totalIncome,
      totalExpense,
      netBalance,
      unreadNotificationsCount: unreadCount,
      budgetMeters,
      latestTransactions: transactions.slice(0, 10).map((t) => ({
        id: t.id,
        amount: toNumber(t.amount),
        description: t.description,
        date: t.date,
        isIncome: Boolean(t.category?.isIncome),
        intent: t.intent,
        categoryId: t.categoryId,
        categoryName: t.category?.name ?? 'Uncategorized',
        categoryColor: t.category?.color ?? '#2F56FF',
        categoryIcon: t.category?.icon ?? 'circle-dollar-sign',
        fromAccountId: t.fromAccountId,
        accountName: t.fromAccount.name,
      })),
      latestSavings: goals.map((g) => ({
        id: g.id,
        title: g.title,
        targetAmount: toNumber(g.amount),
        status: g.status,
        coolingUntil: g.coolingUntil,
      })),
      latestReminders: reminders.map((r) => ({
        id: r.id,
        name: r.name,
        amount: toNumber(r.amount),
        cycle: r.cycle,
        nextBilling: r.nextBilling,
      })),
    });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to load overview', 500);
  }
}
