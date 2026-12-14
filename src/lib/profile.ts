import { prisma } from "@/lib/prisma";
import { areFriends } from "@/lib/friends";

export type ProfileData = {
  user: { username: string; displayName: string; isSelf: boolean };
  games: {
    puzzle: { id: string; name: string; emoji: string; color: string; slug: string };
    completions: number;
    // `ranked` is true when `display` reflects an actual best score (lowest
    // scoreValue across all results). When the puzzle has no parseable
    // score, `display` falls back to the most recent result's full text
    // instead of showing nothing.
    best: { display: string; times: number; ranked: boolean } | null;
  }[];
} | { error: string; status: number };

export async function getProfileData(viewerId: string, username: string): Promise<ProfileData> {
  const target = await prisma.user.findUnique({ where: { username: username.toLowerCase() } });
  if (!target) return { error: "User not found.", status: 404 };

  const isSelf = target.id === viewerId;
  const isFriend = isSelf || (await areFriends(viewerId, target.id));
  if (!isFriend) return { error: "This profile is only visible to friends.", status: 403 };

  const groups = await prisma.result.groupBy({
    by: ["puzzleId"],
    where: { userId: target.id },
    _count: { _all: true },
    _min: { scoreValue: true },
  });

  const puzzles = groups.length
    ? await prisma.puzzle.findMany({ where: { id: { in: groups.map((g) => g.puzzleId) } } })
    : [];
  const puzzleById = new Map(puzzles.map((p) => [p.id, p]));

  const games = await Promise.all(
    groups.map(async (g) => {
      const puzzle = puzzleById.get(g.puzzleId)!;
      let best: { display: string; times: number; ranked: boolean } | null = null;
      if (g._min.scoreValue != null) {
        const [times, sample] = await Promise.all([
          prisma.result.count({
            where: { userId: target.id, puzzleId: g.puzzleId, scoreValue: g._min.scoreValue },
          }),
          prisma.result.findFirst({
            where: { userId: target.id, puzzleId: g.puzzleId, scoreValue: g._min.scoreValue },
            orderBy: { createdAt: "desc" },
          }),
        ]);
        if (sample) best = { display: sample.display, times, ranked: true };
      } else {
        // No parseable score for this puzzle — show the most recent result's
        // full text instead of nothing.
        const latest = await prisma.result.findFirst({
          where: { userId: target.id, puzzleId: g.puzzleId },
          orderBy: { createdAt: "desc" },
        });
        if (latest) best = { display: latest.display, times: 1, ranked: false };
      }
      return {
        puzzle: {
          id: puzzle.id,
          name: puzzle.name,
          emoji: puzzle.emoji,
          color: puzzle.color,
          slug: puzzle.slug,
        },
        completions: g._count._all,
        best,
      };
    })
  );

  games.sort((a, b) => a.puzzle.name.localeCompare(b.puzzle.name));

  return { user: { username: target.username, displayName: target.displayName, isSelf }, games };
}
