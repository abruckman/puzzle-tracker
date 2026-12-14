import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { areFriends } from "@/lib/friends";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const body = await req.json().catch(() => null);
  const text = String(body?.text ?? "").trim().slice(0, 300);
  if (!text) return NextResponse.json({ error: "Comment can't be empty." }, { status: 400 });

  const result = await prisma.result.findUnique({ where: { id } });
  if (!result) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (!(await areFriends(me.id, result.userId))) {
    return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  }

  const comment = await prisma.comment.create({
    data: { resultId: id, userId: me.id, text },
    include: { user: { select: { username: true, displayName: true } } },
  });

  return NextResponse.json({ comment });
}
