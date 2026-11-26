import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';

export async function PATCH(_: Request, { params }: { params: { id: string } }) {
  try {
    const row = await prisma.notification.update({
      where: { id: params.id },
      data: { read: true },
    });
    return ok(row);
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to update notification', 500);
  }
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  try {
    await prisma.notification.delete({ where: { id: params.id } });
    return ok({ deleted: params.id });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to delete notification', 500);
  }
}
