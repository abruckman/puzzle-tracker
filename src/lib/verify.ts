// Per-puzzle result verification. Each Puzzle DB object may carry a JSON
// VerifyConfig describing how to pull a puzzle number/date and a score out
// of pasted share-text, so new puzzles can be verified without code changes.
// Puzzles with no config are stored as-is, unverified.

export type VerifyConfig = {
  regex: string;
  flags?: string;
  // Named capture group holding a sequential puzzle number (commas allowed).
  numberGroup?: string;
  epochDate?: string; // YYYY-MM-DD release date of `epochNumber`
  epochNumber?: number;
  // Named capture group holding a literal date instead of a number.
  dateGroup?: string;
  // "Month D" is a bare "December 13" with no year — matched against
  // today's month/day only.
  dateFormat?: "YYYY-MM-DD" | "M/D/YYYY" | "Month D";
  // Named capture group holding the score, e.g. "4" or "X".
  scoreGroup?: string;
  maxScore?: number;
  failToken?: string;
  // Set true for point scores where higher is better (e.g. "940/1000"),
  // as opposed to the default attempt-count convention (lower is better).
  higherIsBetter?: boolean;
};

export type ParsedResult = {
  matched: boolean;
  display: string;
  success: boolean | null;
  scoreValue: number | null;
  /** null = puzzle has no date check configured */
  dateOk: boolean | null;
  parsedLabel?: string;
};

function toUtcDays(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, (m ?? 1) - 1, d ?? 1) / 86_400_000;
}

const MONTH_NAMES = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

// Returns "MM-DD" (no year) for "Month D" input, or a full "YYYY-MM-DD"
// for the other formats.
function normalizeDate(raw: string, format: VerifyConfig["dateFormat"]): string | null {
  const trimmed = raw.trim();
  if (format === "Month D") {
    const m = trimmed.match(/^([A-Za-z]+)\s+(\d{1,2})$/);
    if (!m) return null;
    const monthIndex = MONTH_NAMES.indexOf(m[1].toLowerCase());
    if (monthIndex === -1) return null;
    return `${String(monthIndex + 1).padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  }
  if (format === "M/D/YYYY") {
    const m = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) return null;
    const [, mo, da, yr] = m;
    return `${yr}-${mo.padStart(2, "0")}-${da.padStart(2, "0")}`;
  }
  const m = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  const [, yr, mo, da] = m;
  return `${yr}-${mo.padStart(2, "0")}-${da.padStart(2, "0")}`;
}

// Uses Pacific time explicitly rather than the server's local clock — on
// Vercel that's UTC, which would roll "today" over hours before puzzles
// (released on Pacific midnight) actually reset.
export function todayISO(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function parseResultText(
  configJson: string | null,
  rawText: string,
  todayIso: string
): ParsedResult {
  // Fallback display when there's no score to format nicely: the whole
  // pasted text (not just its first line), so multi-line share grids
  // (e.g. Krillion's number + score + emoji grid) aren't cut down to just
  // a title line.
  const fullText = rawText.trim().slice(0, 300);

  if (!configJson) {
    return { matched: true, display: fullText, success: null, scoreValue: null, dateOk: null };
  }

  let config: VerifyConfig;
  try {
    config = JSON.parse(configJson);
  } catch {
    return { matched: true, display: fullText, success: null, scoreValue: null, dateOk: null };
  }

  let match: RegExpMatchArray | null;
  try {
    match = rawText.match(new RegExp(config.regex, config.flags ?? "i"));
  } catch {
    match = null;
  }

  if (!match || !match.groups) {
    return { matched: false, display: fullText, success: null, scoreValue: null, dateOk: null };
  }

  let dateOk: boolean | null = null;
  let parsedLabel: string | undefined;

  if (config.numberGroup && config.epochDate && config.epochNumber != null) {
    const raw = match.groups[config.numberGroup]?.replace(/,/g, "");
    const num = raw ? parseInt(raw, 10) : NaN;
    const expected = config.epochNumber + (toUtcDays(todayIso) - toUtcDays(config.epochDate));
    dateOk = Number.isFinite(num) && num === expected;
    parsedLabel = raw ? `#${raw}` : undefined;
  } else if (config.dateGroup) {
    const raw = match.groups[config.dateGroup];
    if (raw) {
      const normalized = normalizeDate(raw, config.dateFormat ?? "YYYY-MM-DD");
      dateOk =
        config.dateFormat === "Month D" ? normalized === todayIso.slice(5) : normalized === todayIso;
      parsedLabel = raw;
    }
  }

  let success: boolean | null = null;
  let scoreValue: number | null = null;
  // `display` always shows the full pasted text — score parsing below only
  // drives ranking/verification, it never collapses what's shown.
  const display = fullText;

  if (config.scoreGroup) {
    const raw = match.groups[config.scoreGroup];
    if (raw != null) {
      if (config.failToken && raw.trim().toUpperCase() === config.failToken.toUpperCase()) {
        success = false;
        scoreValue = (config.maxScore ?? 6) + 1;
      } else {
        const n = parseInt(raw, 10);
        success = true;
        scoreValue = Number.isFinite(n)
          ? config.higherIsBetter && config.maxScore != null
            ? config.maxScore - n
            : n
          : null;
      }
    }
  }

  return { matched: true, display, success, scoreValue, dateOk, parsedLabel };
}
