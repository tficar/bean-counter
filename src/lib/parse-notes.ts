import { CATEGORIES, type Category, type CategoryScores, type ParsedShop } from "./types";

/**
 * Parses coffee_notes.txt into shops, notes, and ratings.
 *
 * The file has no delimiters — structure is implied by position. A shop name is
 * whatever line follows the previous shop's last rating block; a rater name is
 * whatever line is followed by a category line. Everything else is a note.
 * Deriving raters structurally rather than matching a hardcoded name list means
 * a third friend's ratings parse without touching this file.
 */

const CATEGORY_LINE = /^(ambiance|location|price|coffee|food|service)\s*-\s*(-?\d+(?:\.\d+)?)$/i;
const FINAL_RATINGS = /^final ratings$/i;

export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[‘’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Straightens curly apostrophes so "Rose’s" and "Rose's" are never two shops. */
function normalizeName(name: string): string {
  return name.replace(/[‘’]/g, "'");
}

function parseScore(category: Category, raw: string, rater: string, shop: string): number {
  const value = Number(raw);
  const where = `${shop} / ${rater} / ${category}`;

  if (!Number.isFinite(value)) {
    throw new Error(`${where}: "${raw}" is not a number`);
  }
  if (value < 0 || value > 5) {
    throw new Error(`${where}: ${value} is not between 0 and 5`);
  }
  if (!Number.isInteger(value * 4)) {
    throw new Error(`${where}: ${value} is not a quarter point (expected steps of 0.25)`);
  }
  return value;
}

export function parseNotes(text: string): ParsedShop[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !FINAL_RATINGS.test(line));

  const shops: ParsedShop[] = [];
  let current: ParsedShop | null = null;
  // The next unclaimed line starts a new shop: true at the top of the file, and
  // again each time a rating block ends.
  let expectShopName = true;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (CATEGORY_LINE.test(line)) {
      throw new Error(`Line ${i + 1}: "${line}" has no rater above it`);
    }

    const startsRatingBlock = i + 1 < lines.length && CATEGORY_LINE.test(lines[i + 1]);

    if (startsRatingBlock) {
      if (!current) throw new Error(`Line ${i + 1}: ratings for "${line}" precede any shop`);
      const { scores, next } = readRatingBlock(lines, i + 1, line, current.name);
      current.ratings.push({ rater: line, scores });
      i = next - 1;
      expectShopName = true;
      continue;
    }

    if (expectShopName) {
      current = {
        name: normalizeName(line),
        slug: slugify(line),
        noteLines: [],
        ratings: [],
      };
      shops.push(current);
      expectShopName = false;
      continue;
    }

    if (!current) throw new Error(`Line ${i + 1}: "${line}" precedes any shop`);
    current.noteLines.push(line);
  }

  for (const shop of shops) {
    if (shop.ratings.length === 0) {
      throw new Error(`${shop.name}: no ratings found`);
    }
  }

  return shops;
}

function readRatingBlock(
  lines: string[],
  start: number,
  rater: string,
  shop: string,
): { scores: CategoryScores; next: number } {
  const scores: Partial<CategoryScores> = {};
  let i = start;

  for (; i < lines.length; i++) {
    const match = lines[i].match(CATEGORY_LINE);
    if (!match) break;

    const category = match[1].toLowerCase() as Category;
    if (scores[category] !== undefined) {
      throw new Error(`${shop} / ${rater}: ${category} listed twice`);
    }
    scores[category] = parseScore(category, match[2], rater, shop);
  }

  const missing = CATEGORIES.filter((c) => scores[c] === undefined);
  if (missing.length > 0) {
    throw new Error(`${shop} / ${rater}: missing ${missing.join(", ")}`);
  }

  return { scores: scores as CategoryScores, next: i };
}
