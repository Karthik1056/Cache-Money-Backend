import { prisma } from '@/lib/prisma';
import { fail, ok } from '@/lib/api-utils';

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  try {
    await prisma.bill.delete({ where: { id: params.id } });
    return ok({ deleted: params.id });
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to delete bill', 500);
  }
}
