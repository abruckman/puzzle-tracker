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
