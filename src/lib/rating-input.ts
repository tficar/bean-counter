import { CATEGORIES, type CategoryScores } from "./types";

/**
 * Validates a submitted rating before it reaches the database.
 *
 * The sliders can only emit legal values, so this exists for the request that didn't
 * come from the sliders. It reads only the six known categories off the input and
 * ignores everything else, so no caller can smuggle extra columns into the upsert.
 */

/** Matches the `note` length check on the ratings table. */
const NOTE_LIMIT = 2000;

export type ParseResult =
  | { ok: true; scores: CategoryScores }
  | { ok: false; error: string };

export function parseScores(raw: Record<string, string | undefined>): ParseResult {
  const scores = {} as CategoryScores;

  for (const category of CATEGORIES) {
    const value = raw[category];
    if (value === undefined || value.trim() === "") {
      return { ok: false, error: `Missing a score for ${category}.` };
    }

    // Number("") is 0 and Number(" ") is 0, hence the explicit blank check above.
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) {
      return { ok: false, error: `The ${category} score isn't a number.` };
    }
    if (parsed < 0 || parsed > 5) {
      return { ok: false, error: `The ${category} score must be between 0 and 5.` };
    }
    if (!Number.isInteger(parsed * 4)) {
      return { ok: false, error: `The ${category} score must land on a quarter point.` };
    }

    scores[category] = parsed;
  }

  return { ok: true, scores };
}

/** Empty means "no note", not an empty string. Over-long notes are cut rather than
 *  rejected — losing someone's rating over a long note would be a poor trade. */
export function parseNote(raw: string | undefined | null): string | null {
  const trimmed = (raw ?? "").trim();
  if (trimmed === "") return null;
  return trimmed.slice(0, NOTE_LIMIT);
}
