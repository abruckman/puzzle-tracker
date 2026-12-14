import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFriendIds } from "@/lib/friends";
import { todayISO } from "@/lib/verify";

function formatEntry(
  result: {
    id: string;
    display: string;
    success: boolean;
    verified: boolean;
    scoreValue: number | null;
    createdAt: Date;
    userId: string;
    user: { username: string; displayName: string };
    emojiReacts: { emoji: string; userId: string; user: { username: string } }[];
    comments: {
      id: string;
      text: string;
      createdAt: Date;
      user: { username: string; displayName: string };
    }[];
  },
  meId: string
) {
  const reactionMap = new Map<string, { emoji: string; count: number; mine: boolean; usernames: string[] }>();
  for (const r of result.emojiReacts) {
    const entry = reactionMap.get(r.emoji) ?? { emoji: r.emoji, count: 0, mine: false, usernames: [] };
    entry.count += 1;
    entry.usernames.push(r.user.username);
    if (r.userId === meId) entry.mine = true;
    reactionMap.set(r.emoji, entry);
  }

  return {
    resultId: result.id,
    isMe: result.userId === meId,
    username: result.user.username,
    displayName: result.user.displayName,
    display: result.display,
    success: result.success,
    verified: result.verified,
    scoreValue: result.scoreValue,
    createdAt: result.createdAt,
    reactions: Array.from(reactionMap.values()),
    comments: result.comments.map((c) => ({
      id: c.id,
      text: c.text,
      username: c.user.username,
      displayName: c.user.displayName,
      createdAt: c.createdAt,
    })),
  };
}

export async function GET() {
  const me = await getCurrentUser();
  if (!me) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const friendIds = await getFriendIds(me.id);
  const today = todayISO();

  const userPuzzles = await prisma.userPuzzle.findMany({
    where: { userId: me.id },
    include: { puzzle: true },
    orderBy: { order: "asc" },
  });

  const puzzleIds = userPuzzles.map((up) => up.puzzleId);
  const allResults = puzzleIds.length
    ? await prisma.result.findMany({
        where: {
          puzzleId: { in: puzzleIds },
          puzzleDate: today,
          userId: { in: [me.id, ...friendIds] },
        },
        include: {
          user: { select: { username: true, displayName: true } },
          emojiReacts: { include: { user: { select: { username: true } } } },
          comments: {
            orderBy: { createdAt: "asc" },
            include: { user: { select: { username: true, displayName: true } } },
          },
        },
      })
    : [];

  const resultsByPuzzle = new Map<string, typeof allResults>();
  for (const r of allResults) {
    const list = resultsByPuzzle.get(r.puzzleId) ?? [];
    list.push(r);
    resultsByPuzzle.set(r.puzzleId, list);
  }

  const cards = userPuzzles.map((up) => {
    const results = resultsByPuzzle.get(up.puzzleId) ?? [];
    const mine = results.find((r) => r.userId === me.id);
    const entries = mine
      ? results
          .map((r) => formatEntry(r, me.id))
          .sort((a, b) => (a.isMe ? -1 : b.isMe ? 1 : a.displayName.localeCompare(b.displayName)))
      : [];

    return {
      userPuzzleId: up.id,
      puzzle: {
        id: up.puzzle.id,
        slug: up.puzzle.slug,
        name: up.puzzle.name,
        url: up.puzzle.url,
        emoji: up.puzzle.emoji,
        color: up.puzzle.color,
        hasVerification: !!up.puzzle.verifyConfig,
      },
      completed: !!mine,
      myResultId: mine?.id ?? null,
      entries,
    };
  });

  return NextResponse.json({ me: { username: me.username, displayName: me.displayName }, cards });
}
