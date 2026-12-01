import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';
import { getAuthUserId } from '@/lib/request-auth';

export const dynamic = 'force-dynamic';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);
    const { id } = await params;

    const existing = await prisma.notification.findFirst({ where: { id, userId } });
    if (!existing) return fail('Notification not found', 404);

    const updated = await prisma.notification.update({ where: { id }, data: { read: true } });
    return ok(updated);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to mark notification read', 500);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = getAuthUserId(req);
    if (!userId) return fail('Unauthorized', 401);
    const { id } = await params;

    const existing = await prisma.notification.findFirst({ where: { id, userId } });
    if (!existing) return fail('Notification not found', 404);

    await prisma.notification.delete({ where: { id } });
    return ok({ deleted: true });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to delete notification', 500);
  }
}
