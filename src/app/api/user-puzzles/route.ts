import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const puzzleId = String(body?.puzzleId ?? "");
  const puzzle = await prisma.puzzle.findUnique({ where: { id: puzzleId } });
  if (!puzzle) return NextResponse.json({ error: "Puzzle not found." }, { status: 404 });

  const existing = await prisma.userPuzzle.findUnique({
    where: { userId_puzzleId: { userId: me.id, puzzleId } },
  });
  if (existing) return NextResponse.json({ userPuzzle: existing });

  const maxOrder = await prisma.userPuzzle.aggregate({
    where: { userId: me.id },
    _max: { order: true },
  });
  const userPuzzle = await prisma.userPuzzle.create({
    data: { userId: me.id, puzzleId, order: (maxOrder._max.order ?? -1) + 1 },
  });

  return NextResponse.json({ userPuzzle });
}

// Body: { order: string[] } — list of userPuzzle ids in the desired order.
export async function PATCH(req: Request) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const order: string[] = Array.isArray(body?.order) ? body.order : [];

  const mine = await prisma.userPuzzle.findMany({ where: { userId: me.id }, select: { id: true } });
  const mineIds = new Set(mine.map((m) => m.id));
  if (order.some((id) => !mineIds.has(id))) {
    return NextResponse.json({ error: "Invalid puzzle list." }, { status: 400 });
  }

  await prisma.$transaction(
    order.map((id, index) => prisma.userPuzzle.update({ where: { id }, data: { order: index } }))
  );

  return NextResponse.json({ ok: true });
}
