import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

const createReminderSchema = z.object({
  name: z.string().min(1),
  amount: z.number().nonnegative().default(0),
  cycle: z.enum(['ONE_TIME', 'DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY']).default('MONTHLY'),
  nextBilling: z.string(),
  category: z.string().default('Subscription'),
  notes: z.string().optional(),
});

export async function GET() {
  try {
    const rows = await prisma.subscription.findMany({
      where: { deletedAt: null },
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
    const body = await req.json();
    const parsed = createReminderSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.message, 400);

    const row = await prisma.subscription.create({
      data: {
        name: parsed.data.name,
        amount: parsed.data.amount,
        cycle: parsed.data.cycle,
        nextBilling: new Date(parsed.data.nextBilling),
        category: parsed.data.category,
        notes: parsed.data.notes,
      },
    });
    return ok({ ...row, amount: toNumber(row.amount) }, 201);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to create reminder', 500);
  }
}
