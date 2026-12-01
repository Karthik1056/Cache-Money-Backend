import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';
import { getAuthUserId } from '@/lib/request-auth';

export const dynamic = 'force-dynamic';

const createReminderSchema = z.object({
  name: z.string().min(1),
  amount: z.number().nonnegative().default(0),
  cycle: z.enum(['ONE_TIME', 'DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY']).default('MONTHLY'),
  nextBilling: z.string(),
  category: z.string().default('Subscription'),
  reminderTime: z.string().default('09:00'),
  accountId: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function GET(req: Request) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const rows = await prisma.subscription.findMany({
      where: { userId, deletedAt: null },
      orderBy: { nextBilling: 'asc' },
    });
    return ok(
      rows.map((r) => ({
        id: r.id,
        name: r.name,
        category: r.category,
        amount: toNumber(r.amount),
        cycle: r.cycle,
        nextBilling: r.nextBilling,
        reminderTime: r.reminderTime,
        accountId: r.accountId,
        active: r.active,
        notes: r.notes,
      })),
    );
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to fetch reminders', 500);
  }
}

export async function POST(req: Request) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const parsed = createReminderSchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.message, 400);

    const row = await prisma.subscription.create({
      data: {
        userId,
        name: parsed.data.name,
        amount: parsed.data.amount,
        cycle: parsed.data.cycle,
        nextBilling: new Date(parsed.data.nextBilling),
        category: parsed.data.category,
        reminderTime: parsed.data.reminderTime,
        accountId: parsed.data.accountId ?? null,
        notes: parsed.data.notes ?? null,
      },
    });
    return ok({ ...row, amount: toNumber(row.amount) }, 201);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to create reminder', 500);
  }
}
