import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slug";
import type { VerifyConfig } from "@/lib/verify";

export async function GET() {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const [puzzles, mine] = await Promise.all([
    prisma.puzzle.findMany({ orderBy: { name: "asc" } }),
    prisma.userPuzzle.findMany({ where: { userId: me.id }, select: { puzzleId: true } }),
  ]);
  const addedIds = new Set(mine.map((m) => m.puzzleId));

  return NextResponse.json({
    puzzles: puzzles.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      url: p.url,
      emoji: p.emoji,
      color: p.color,
      hasVerification: !!p.verifyConfig,
      added: addedIds.has(p.id),
    })),
  });
}

// Creates a brand-new puzzle in the global catalog (anyone can add a new
// puzzle "type") and immediately adds it to the creator's own feed.
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const url = String(body?.url ?? "").trim();
  const emoji = String(body?.emoji ?? "🧩").trim() || "🧩";
  const color = String(body?.color ?? "#5b8def").trim();

  if (!name) return NextResponse.json({ error: "Name is required." }, { status: 400 });
  if (!/^https?:\/\//i.test(url)) {
    return NextResponse.json({ error: "A valid link (https://...) is required." }, { status: 400 });
  }

  let verifyConfig: string | null = null;
  const regex = String(body?.regex ?? "").trim();
  if (regex) {
    const cfg: VerifyConfig = {
      regex,
      flags: "i",
      numberGroup: body?.numberGroup || undefined,
      dateGroup: body?.dateGroup || undefined,
      dateFormat: body?.dateFormat || undefined,
      epochDate: body?.epochDate || undefined,
      epochNumber: body?.epochNumber ? Number(body.epochNumber) : undefined,
      scoreGroup: body?.scoreGroup || undefined,
      maxScore: body?.maxScore ? Number(body.maxScore) : undefined,
      failToken: body?.failToken || undefined,
      higherIsBetter: !!body?.higherIsBetter,
    };
    try {
      new RegExp(cfg.regex);
      verifyConfig = JSON.stringify(cfg);
    } catch {
      return NextResponse.json({ error: "That verification pattern isn't a valid regex." }, { status: 400 });
    }
  }

  let slug = slugify(name);
  for (let i = 0; i < 20; i++) {
    const clash = await prisma.puzzle.findUnique({ where: { slug } });
    if (!clash) break;
    slug = `${slugify(name)}-${Math.random().toString(36).slice(2, 5)}`;
  }

  const puzzle = await prisma.puzzle.create({
    data: { slug, name, url, emoji, color, verifyConfig, createdById: me.id },
  });

  const maxOrder = await prisma.userPuzzle.aggregate({
    where: { userId: me.id },
    _max: { order: true },
  });
  await prisma.userPuzzle.create({
    data: { userId: me.id, puzzleId: puzzle.id, order: (maxOrder._max.order ?? -1) + 1 },
  });

  return NextResponse.json({ puzzle });
}
