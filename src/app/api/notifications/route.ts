import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';
import { getAuthUserId } from '@/lib/request-auth';

export const dynamic = 'force-dynamic';

const createNotifSchema = z.object({
  type: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string(),
  icon: z.string().default('bell'),
});

export async function GET(req: Request) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const rows = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return ok(rows);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to fetch notifications', 500);
  }
}

export async function POST(req: Request) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const parsed = createNotifSchema.safeParse(await req.json());
    if (!parsed.success) return fail(parsed.error.message, 400);

    const created = await prisma.notification.create({
      data: { ...parsed.data, userId },
    });
    return ok(created, 201);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to create notification', 500);
  }
}

export async function PATCH(req: Request) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    await prisma.notification.updateMany({ where: { userId }, data: { read: true } });
    return ok({ updated: true });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to mark notifications read', 500);
  }
}
