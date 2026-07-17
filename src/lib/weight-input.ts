import { CATEGORIES, type Weights } from "./types";

/**
 * Validates a weighting before it is saved to a profile.
 *
 * The sliders can only emit legal values, so this guards the request that didn't come
 * from the sliders. Range is 0–5 to match the DB check constraint on profiles.weights;
 * only the six known categories are read, so no caller can smuggle extra keys into the
 * jsonb blob.
 */
export type ParseWeightsResult =
  | { ok: true; weights: Weights }
  | { ok: false; error: string };

export function parseWeights(raw: Record<string, unknown>): ParseWeightsResult {
  const weights = {} as Weights;

  for (const category of CATEGORIES) {
    const value = raw[category];
    if (value === undefined || value === null || value === "") {
      return { ok: false, error: `Missing a weight for ${category}.` };
    }

    const parsed = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(parsed)) {
      return { ok: false, error: `The ${category} weight isn't a number.` };
    }
    if (parsed < 0 || parsed > 5) {
      return { ok: false, error: `The ${category} weight must be between 0 and 5.` };
    }

    weights[category] = parsed;
  }

  return { ok: true, weights };
}
