import { PrismaClient } from "@prisma/client";
import type { VerifyConfig } from "../src/lib/verify";

const prisma = new PrismaClient();

const wordleConfig: VerifyConfig = {
  regex: "Wordle\\s+(?<num>[\\d,]+)\\s+(?<score>[1-6X])\\/6",
  flags: "i",
  numberGroup: "num",
  epochDate: "2021-06-19",
  epochNumber: 1,
  scoreGroup: "score",
  maxScore: 6,
  failToken: "X",
};

const connectionsConfig: VerifyConfig = {
  regex: "Puzzle\\s*#(?<num>[\\d,]+)",
  flags: "i",
  numberGroup: "num",
  epochDate: "2023-06-12",
  epochNumber: 1,
};

// Share text looks like:
//   www.pinpointsf.com December 13
//   75🌉100🏘️97🌳100📍98🍴
//   Final Score: 940
// No year, and the score is points out of 1000 where higher is better
// (the opposite of Wordle's attempt-count convention).
const pinpointSfConfig: VerifyConfig = {
  regex:
    "pinpointsf\\.com\\s+(?<date>(?:January|February|March|April|May|June|July|August|September|October|November|December)\\s+\\d{1,2})[\\s\\S]*Final Score:\\s*(?<score>\\d+)",
  flags: "i",
  dateGroup: "date",
  dateFormat: "Month D",
  scoreGroup: "score",
  maxScore: 1000,
  higherIsBetter: true,
};

// Share text looks like:
//   www.maptap.gg December 13
//   98🔥 100🎯 90👑 99🔥 98🔥
//   Final score: 969
// Same template as Pinpoint SF (no-year date, points out of 1000, higher
// is better).
const maptapConfig: VerifyConfig = {
  regex:
    "maptap\\.gg\\s+(?<date>(?:January|February|March|April|May|June|July|August|September|October|November|December)\\s+\\d{1,2})[\\s\\S]*Final score:\\s*(?<score>\\d+)",
  flags: "i",
  dateGroup: "date",
  dateFormat: "Month D",
  scoreGroup: "score",
  maxScore: 1000,
  higherIsBetter: true,
};

// Share text looks like:
//   Krillion #151 🦐
//   470
//
//   🦑🏮🦑🦑🦑🏮🦑
// Sequential puzzle number like Wordle/Connections, so day-verification
// works the same way. Epoch backed out from #151 == 2026-12-13 (the day
// this example was shared) — adjust epochDate if that assumption is wrong.
// The "470" score and the emoji grid aren't parsed: their meaning isn't
// documented anywhere on the site, so better to leave them unverified than
// guess at scoring semantics and rank people on a made-up metric.
const krillionConfig: VerifyConfig = {
  regex: "Krillion\\s*#(?<num>\\d+)",
  flags: "i",
  numberGroup: "num",
  epochDate: "2026-07-16",
  epochNumber: 1,
};

// Share text looks like:
//   #Tradle #1744 2/6
//   🟩🟩🟩🟩🟨
//   🟩🟩🟩🟩🟩
// Wordle-style X/6 scoring with a sequential puzzle number. Epoch backed
// out from #1744 == 2026-12-13 (the day this example was shared).
const tradleConfig: VerifyConfig = {
  regex: "Tradle\\s*#(?<num>[\\d,]+)\\s+(?<score>[1-6X])\\/6",
  flags: "i",
  numberGroup: "num",
  epochDate: "2022-03-06",
  epochNumber: 1,
  scoreGroup: "score",
  maxScore: 6,
  failToken: "X",
};

const catalog = [
  {
    slug: "wordle",
    name: "Wordle",
    url: "https://www.nytimes.com/games/wordle/index.html",
    emoji: "🟩",
    color: "#3fb66f",
    verifyConfig: JSON.stringify(wordleConfig),
  },
  {
    slug: "connections",
    name: "NYT Connections",
    url: "https://www.nytimes.com/games/connections",
    emoji: "🟪",
    color: "#8b5cf6",
    verifyConfig: JSON.stringify(connectionsConfig),
  },
  {
    slug: "framed",
    name: "Framed",
    url: "https://framed.wtf",
    emoji: "🎬",
    color: "#e0b84a",
    verifyConfig: null as string | null,
  },
  {
    slug: "worldle",
    name: "Worldle",
    url: "https://worldle.teuteuf.fr/",
    emoji: "🌍",
    color: "#5b8def",
    verifyConfig: null as string | null,
  },
  {
    slug: "tradle",
    name: "Tradle",
    url: "https://oec.world/en/games/tradle",
    emoji: "📦",
    color: "#f59e0b",
    verifyConfig: JSON.stringify(tradleConfig),
  },
  {
    slug: "krillion",
    name: "Krillion",
    url: "https://krillion.io/",
    emoji: "🐡",
    color: "#2dd4bf",
    verifyConfig: JSON.stringify(krillionConfig),
  },
  {
    slug: "maptap",
    name: "MapTap",
    url: "https://maptap.gg/",
    emoji: "🌍",
    color: "#3b82f6",
    verifyConfig: JSON.stringify(maptapConfig),
  },
  {
    slug: "pinpoint-sf",
    name: "Pinpoint SF",
    url: "https://pinpointsf.com/",
    emoji: "🎯",
    color: "#ea580c",
    verifyConfig: JSON.stringify(pinpointSfConfig),
  },
];

async function main() {
  for (const puzzle of catalog) {
    await prisma.puzzle.upsert({
      where: { slug: puzzle.slug },
      update: {
        name: puzzle.name,
        url: puzzle.url,
        emoji: puzzle.emoji,
        color: puzzle.color,
        verifyConfig: puzzle.verifyConfig,
      },
      create: puzzle,
    });
  }
  console.log(`Seeded ${catalog.length} puzzles.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
