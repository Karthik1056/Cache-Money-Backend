import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';
import { getAuthUserId } from '@/lib/request-auth';

export const dynamic = 'force-dynamic';

const createBillSchema = z.object({
  title: z.string().min(1),
  billerName: z.string().optional().nullable(),
  amount: z.number().positive(),
  dueDate: z.string(),
  categoryId: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export async function GET(req: Request) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const bills = await prisma.bill.findMany({
      where: { userId },
      include: { category: true },
      orderBy: { dueDate: 'asc' },
    });
    return ok(
      bills.map((b) => ({
        id: b.id,
        title: b.title,
        billerName: b.billerName,
        amount: toNumber(b.amount),
        dueDate: b.dueDate,
        status: b.status,
        categoryId: b.categoryId,
        categoryName: b.category?.name ?? null,
        notes: b.notes,
        paidAt: b.paidAt,
      })),
    );
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to fetch bills', 500);
  }
}

export async function POST(req: Request) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const parsed = createBillSchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.message, 400);

    const dueDate = new Date(parsed.data.dueDate);
    const status = dueDate < new Date() ? 'OVERDUE' : 'DUE';
    const bill = await prisma.bill.create({
      data: {
        userId,
        title: parsed.data.title,
        billerName: parsed.data.billerName ?? null,
        amount: parsed.data.amount,
        dueDate,
        status,
        categoryId: parsed.data.categoryId ?? null,
        notes: parsed.data.notes ?? null,
      },
    });
    return ok({ ...bill, amount: toNumber(bill.amount) }, 201);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to create bill', 500);
  }
}
