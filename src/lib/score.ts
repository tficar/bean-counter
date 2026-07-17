import { CATEGORIES, type CategoryScores, type Weights } from "./types";

/**
 * Scoring is a pure view over stored ratings. Nothing here writes, and no weighted
 * result is ever persisted — a rating is six raw numbers forever, and each viewer's
 * weights decide what those numbers add up to for them.
 */

/** Mean of each category across raters. null when there are no ratings yet. */
export function averageScores(ratings: CategoryScores[]): CategoryScores | null {
  if (ratings.length === 0) return null;

  const result = {} as CategoryScores;
  for (const category of CATEGORIES) {
    const sum = ratings.reduce((acc, r) => acc + r[category], 0);
    result[category] = sum / ratings.length;
  }
  return result;
}

/**
 * Weighted mean of the six categories, on the same 0-5 scale as its inputs.
 * null when every weight is zero — the viewer has said nothing matters, which is a
 * question with no answer rather than a score of zero.
 */
export function weightedScore(scores: CategoryScores, weights: Weights): number | null {
  let weighted = 0;
  let total = 0;

  for (const category of CATEGORIES) {
    const weight = weights[category];
    if (weight < 0) throw new Error(`Weight for ${category} is negative (${weight})`);
    weighted += scores[category] * weight;
    total += weight;
  }

  return total === 0 ? null : weighted / total;
}

/** Convenience for the common path: a shop's ratings seen through a viewer's weights. */
export function shopScore(ratings: CategoryScores[], weights: Weights): number | null {
  const averages = averageScores(ratings);
  return averages === null ? null : weightedScore(averages, weights);
}
