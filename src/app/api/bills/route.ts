import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

const createBillSchema = z.object({
  title: z.string().min(1),
  billerName: z.string().optional(),
  amount: z.number().positive(),
  dueDate: z.string(),
  categoryId: z.string().optional().nullable(),
  notes: z.string().optional(),
});

export async function GET() {
  try {
    const bills = await prisma.bill.findMany({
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
    const body = await req.json();
    const parsed = createBillSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.message, 400);

    const due = new Date(parsed.data.dueDate);
    const status = due < new Date() ? 'OVERDUE' : 'DUE';

    const bill = await prisma.bill.create({
      data: {
        title: parsed.data.title,
        billerName: parsed.data.billerName,
        amount: parsed.data.amount,
        dueDate: due,
        categoryId: parsed.data.categoryId ?? null,
        notes: parsed.data.notes,
        status,
      },
    });
    return ok({ ...bill, amount: toNumber(bill.amount) }, 201);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to create bill', 500);
  }
}
