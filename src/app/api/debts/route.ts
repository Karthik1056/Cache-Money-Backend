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

const createDebtSchema = z.object({
  title: z.string().min(1),
  principal: z.number().positive(),
  remaining: z.number().min(0).optional(),
  interestRate: z.number().min(0).default(0),
  emiAmount: z.number().positive(),
  nextDueDate: z.string(),
});

export async function GET(req: Request) {
  try {
    const userId = getUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const debts = await prisma.debtEmi.findMany({
      where: { userId },
      orderBy: { nextDueDate: 'asc' },
    });
    return ok(debts);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to fetch debts', 500);
  }
}

export async function POST(req: Request) {
  try {
    const userId = getUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const body = await req.json();
    const parsed = createDebtSchema.safeParse(body);
    if (!parsed.success) return fail('Invalid debt payload', 400);

    const created = await prisma.debtEmi.create({
      data: {
        userId,
        title: parsed.data.title,
        principal: parsed.data.principal,
        remaining: parsed.data.remaining ?? parsed.data.principal,
        interestRate: parsed.data.interestRate,
        emiAmount: parsed.data.emiAmount,
        nextDueDate: new Date(parsed.data.nextDueDate),
      },
    });
    return ok(created, 201);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to create debt', 500);
  }
}

export async function PATCH(req: Request) {
  try {
    const userId = getUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const body = await req.json();
    const id = typeof body?.id === 'string' ? body.id : '';
    if (!id) return fail('Missing debt id', 400);

    const existing = await prisma.debtEmi.findFirst({ where: { id, userId } });
    if (!existing) return fail('Debt not found', 404);

    const nextDue = new Date(existing.nextDueDate);
    nextDue.setMonth(nextDue.getMonth() + 1);

    const updated = await prisma.debtEmi.update({
      where: { id },
      data: {
        remaining: Math.max(0, existing.remaining - existing.emiAmount),
        nextDueDate: nextDue,
      },
    });
    return ok(updated);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to pay EMI', 500);
  }
}
