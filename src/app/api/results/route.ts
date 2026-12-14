import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { parseResultText, todayISO } from "@/lib/verify";

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const puzzleId = String(body?.puzzleId ?? "");
  const rawText = String(body?.rawText ?? "").trim();
  const force = !!body?.force;

  if (!rawText) return NextResponse.json({ error: "Paste your result first." }, { status: 400 });

  const userPuzzle = await prisma.userPuzzle.findUnique({
    where: { userId_puzzleId: { userId: me.id, puzzleId } },
    include: { puzzle: true },
  });
  if (!userPuzzle) {
    return NextResponse.json({ error: "You haven't added that puzzle." }, { status: 404 });
  }

  const today = todayISO();
  const parsed = parseResultText(userPuzzle.puzzle.verifyConfig, rawText, today);

  if (parsed.matched && parsed.dateOk === false && !force) {
    return NextResponse.json(
      {
        needsConfirm: true,
        message: `That looks like ${userPuzzle.puzzle.name} ${parsed.parsedLabel ?? ""} — not today's puzzle. Save it anyway?`,
      },
      { status: 409 }
    );
  }

  const verified = parsed.matched && parsed.dateOk !== false;
  const success = parsed.success ?? true;
  const display = parsed.display || rawText.slice(0, 80);

  const result = await prisma.result.upsert({
    where: { userId_puzzleId_puzzleDate: { userId: me.id, puzzleId, puzzleDate: today } },
    update: { rawText, display, success, verified, scoreValue: parsed.scoreValue },
    create: {
      userId: me.id,
      puzzleId,
      puzzleDate: today,
      rawText,
      display,
      success,
      verified,
      scoreValue: parsed.scoreValue,
    },
  });

  return NextResponse.json({ result });
}
