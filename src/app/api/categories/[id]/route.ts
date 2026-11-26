import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  try {
    await prisma.category.update({
      where: { id: params.id },
      data: { deletedAt: new Date() },
    });
    return ok({ deleted: params.id });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to delete category', 500);
  }
}
