import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const rows = await prisma.notification.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return ok(rows);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to fetch notifications', 500);
  }
}

export async function PATCH() {
  try {
    await prisma.notification.updateMany({
      where: { read: false },
      data: { read: true },
    });
    return ok({ markedAllRead: true });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to mark notifications read', 500);
  }
}
