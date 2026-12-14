import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { areFriends } from "@/lib/friends";

const ALLOWED_EMOJI = ["👍", "🔥", "😂", "😮", "😢", "🎉", "💀", "👏"];

// Toggles an emoji reaction on/off for the current user.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const body = await req.json().catch(() => null);
  const emoji = String(body?.emoji ?? "");
  if (!ALLOWED_EMOJI.includes(emoji)) {
    return NextResponse.json({ error: "Unsupported emoji." }, { status: 400 });
  }

  const result = await prisma.result.findUnique({ where: { id } });
  if (!result) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (!(await areFriends(me.id, result.userId))) {
    return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  }

  const existing = await prisma.emojiReaction.findUnique({
    where: { resultId_userId_emoji: { resultId: id, userId: me.id, emoji } },
  });

  if (existing) {
    await prisma.emojiReaction.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true, active: false });
  }

  await prisma.emojiReaction.create({ data: { resultId: id, userId: me.id, emoji } });
  return NextResponse.json({ ok: true, active: true });
}
