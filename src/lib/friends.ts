import { prisma } from "@/lib/prisma";

export async function getFriendIds(userId: string): Promise<string[]> {
  const rows = await prisma.friendship.findMany({
    where: { OR: [{ userAId: userId }, { userBId: userId }] },
    select: { userAId: true, userBId: true },
  });
  return rows.map((r) => (r.userAId === userId ? r.userBId : r.userAId));
}

export async function areFriends(userId: string, otherId: string): Promise<boolean> {
  if (userId === otherId) return true;
  const [a, b] = userId < otherId ? [userId, otherId] : [otherId, userId];
  const row = await prisma.friendship.findUnique({
    where: { userAId_userBId: { userAId: a, userBId: b } },
  });
  return !!row;
}

export async function addFriendship(userId: string, otherId: string) {
  const [a, b] = userId < otherId ? [userId, otherId] : [otherId, userId];
  return prisma.friendship.upsert({
    where: { userAId_userBId: { userAId: a, userBId: b } },
    update: {},
    create: { userAId: a, userBId: b },
  });
}
