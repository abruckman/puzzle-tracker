import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { addFriendship, getFriendIds } from "@/lib/friends";

export async function GET() {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const friendIds = await getFriendIds(me.id);
  const friends = friendIds.length
    ? await prisma.user.findMany({
        where: { id: { in: friendIds } },
        select: { id: true, username: true, displayName: true },
        orderBy: { displayName: "asc" },
      })
    : [];

  return NextResponse.json({ inviteCode: me.inviteCode, friends });
}

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const code = String(body?.code ?? "").trim().toUpperCase();
  if (!code) return NextResponse.json({ error: "Enter an invite code." }, { status: 400 });

  if (code === me.inviteCode) {
    return NextResponse.json({ error: "That's your own invite code." }, { status: 400 });
  }

  const other = await prisma.user.findUnique({ where: { inviteCode: code } });
  if (!other) {
    return NextResponse.json({ error: "No user found with that code." }, { status: 404 });
  }

  await addFriendship(me.id, other.id);
  return NextResponse.json({ ok: true, friend: { username: other.username, displayName: other.displayName } });
}
