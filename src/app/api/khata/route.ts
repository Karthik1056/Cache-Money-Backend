import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { fail, ok, toNumber } from '@/lib/api-utils';
import { verifyAccessToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

function getUserId(req: Request): string | null {
  const auth = req.headers.get('authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) return null;
  const payload = verifyAccessToken(token);
  return payload?.sub ?? null;
}

// ─── GET /api/khata ──────────────────────────────────────────────────────────
// Returns all KhataGroups where the caller is the creator OR has an entry.
export async function GET(req: Request) {
  try {
    const userId = getUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const groups = await prisma.khataGroup.findMany({
      where: {
        OR: [
          { createdById: userId },
          { entries: { some: { ownerUserId: userId } } },
        ],
      },
      include: {
        createdBy: { select: { id: true, name: true, phone: true } },
        entries: {
          include: {
            owner: { select: { id: true, name: true, avatarUrl: true } },
          },
          orderBy: { friendName: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return ok(
      groups.map((g) => ({
        id: g.id,
        title: g.title,
        totalAmount: toNumber(g.totalAmount),
        createdById: g.createdById,
        createdByName: g.createdBy.name,
        createdAt: g.createdAt,
        entries: g.entries.map((e) => ({
          id: e.id,
          groupId: e.groupId,
          friendName: e.friendName,
          friendPhone: e.friendPhone,
          ownerUserId: e.ownerUserId,
          ownerName: e.owner?.name ?? null,
          ownerAvatar: e.owner?.avatarUrl ?? null,
          amount: toNumber(e.amount),
          type: e.type,
          settled: e.settled,
          settledAt: e.settledAt,
          notes: e.notes,
          dueDate: e.dueDate,
          createdAt: e.createdAt,
        })),
      })),
    );
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to fetch khata', 500);
  }
}

// ─── POST /api/khata ─────────────────────────────────────────────────────────
// Creates a new KhataGroup + entries. Resolves friendPhone → ownerUserId if
// the friend already has an account.
const entrySchema = z.object({
  friendName: z.string().min(1),
  friendPhone: z.string().optional().nullable(),
  amount: z.number().positive(),
  type: z.enum(['toCollect', 'toPay']),
  notes: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable(),
});

const createSchema = z.object({
  title: z.string().min(1),
  totalAmount: z.number().positive(),
  entries: z.array(entrySchema).min(1),
});

export async function POST(req: Request) {
  try {
    const userId = getUserId(req);
    if (!userId) return fail('Unauthorized', 401);

    const body = await req.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) return fail(parsed.error.message, 400);

    const { title, totalAmount, entries } = parsed.data;

    // Resolve friendPhone → ownerUserId for existing users.
    const phones = entries
      .map((e) => e.friendPhone?.trim())
      .filter((p): p is string => !!p);

    const existingUsers =
      phones.length > 0
        ? await prisma.appUser.findMany({
            where: { phone: { in: phones } },
            select: { id: true, phone: true },
          })
        : [];

    const phoneToUserId = new Map(existingUsers.map((u) => [u.phone, u.id]));

    const group = await prisma.khataGroup.create({
      data: {
        title: title.trim(),
        totalAmount,
        createdById: userId,
        entries: {
          create: entries.map((e) => {
            const phone = e.friendPhone?.trim() || null;
            const resolvedUserId = phone ? (phoneToUserId.get(phone) ?? null) : null;
            return {
              friendName: e.friendName.trim(),
              friendPhone: phone,
              ownerUserId: resolvedUserId,
              amount: e.amount,
              type: e.type,
              notes: e.notes?.trim() || null,
              dueDate: e.dueDate ? new Date(e.dueDate) : null,
            };
          }),
        },
      },
      include: {
        entries: true,
      },
    });

    return ok(
      {
        id: group.id,
        title: group.title,
        totalAmount: toNumber(group.totalAmount),
        createdById: group.createdById,
        createdAt: group.createdAt,
        entries: group.entries.map((e) => ({
          id: e.id,
          groupId: e.groupId,
          friendName: e.friendName,
          friendPhone: e.friendPhone,
          ownerUserId: e.ownerUserId,
          amount: toNumber(e.amount),
          type: e.type,
          settled: e.settled,
          settledAt: e.settledAt,
          notes: e.notes,
          dueDate: e.dueDate,
          createdAt: e.createdAt,
        })),
      },
      201,
    );
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Failed to create split', 500);
  }
}
