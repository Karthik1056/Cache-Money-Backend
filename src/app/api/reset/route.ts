import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';
import { getAuthUserId } from '@/lib/request-auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const body = await req.json().catch(() => ({}));
    const keepSetup = body?.keepSetup === true;

    await prisma.$transaction(async (db) => {
      await db.transaction.deleteMany({ where: { userId } });
      await db.budget.deleteMany({ where: { userId } });
      await db.monthlyTarget.deleteMany({ where: { userId } });
      await db.bill.deleteMany({ where: { userId } });
      await db.wishlistItem.deleteMany({ where: { userId } });
      await db.subscription.deleteMany({ where: { userId } });
      await db.notification.deleteMany({ where: { userId } });
      await db.debtEmi.deleteMany({ where: { userId } });
      await db.khataEntry.deleteMany({
        where: { OR: [{ ownerUserId: userId }, { group: { createdById: userId } }] },
      });
      await db.khataGroup.deleteMany({ where: { createdById: userId } });
      if (!keepSetup) {
        await db.account.updateMany({
          where: { userId },
          data: { salaryTarget: 0, overallExpenseLimit: 0 },
        });
      }
    });

    return ok({ reset: true });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to reset data', 500);
  }
}
