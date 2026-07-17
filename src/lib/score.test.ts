import { describe, expect, it } from "vitest";
import { averageScores, weightedScore } from "./score";
import { DEFAULT_WEIGHTS, type CategoryScores, type Weights } from "./types";

const scores = (o: Partial<CategoryScores>): CategoryScores => ({
  ambiance: 0,
  location: 0,
  price: 0,
  coffee: 0,
  food: 0,
  service: 0,
  ...o,
});

const weights = (o: Partial<Weights>): Weights => ({ ...DEFAULT_WEIGHTS, ...o });

describe("weightedScore", () => {
  it("with default weights is the plain mean of the six", () => {
    const s = scores({ ambiance: 3, location: 3, price: 3, coffee: 3, food: 3, service: 3 });
    expect(weightedScore(s, DEFAULT_WEIGHTS)).toBe(3);
  });

  it("weights each category proportionally", () => {
    const s = scores({ coffee: 5, price: 1 });
    // coffee x3 and price x1, everything else zeroed out
    const w = weights({
      ambiance: 0,
      location: 0,
      food: 0,
      service: 0,
      coffee: 3,
      price: 1,
    });
    expect(weightedScore(s, w)).toBe((5 * 3 + 1 * 1) / 4);
  });

  it("ignores a category weighted to zero", () => {
    const s = scores({ coffee: 5, price: 0 });
    const w = weights({ ambiance: 0, location: 0, food: 0, service: 0, coffee: 1, price: 0 });
    expect(weightedScore(s, w)).toBe(5);
  });

  it("returns null when every weight is zero, rather than dividing by zero", () => {
    const s = scores({ coffee: 5 });
    const w = weights({
      ambiance: 0,
      location: 0,
      price: 0,
      coffee: 0,
      food: 0,
      service: 0,
    });
    expect(weightedScore(s, w)).toBe(null);
  });

  it("rejects a negative weight", () => {
    expect(() => weightedScore(scores({}), weights({ coffee: -1 }))).toThrow(/negative/i);
  });

  it("keeps quarter-point inputs exact", () => {
    const s = scores({ ambiance: 4.75, location: 4.75, price: 4.75, coffee: 4.75, food: 4.75, service: 4.75 });
    expect(weightedScore(s, DEFAULT_WEIGHTS)).toBe(4.75);
  });

  it("never exceeds the 0-5 range it was given", () => {
    const s = scores({ ambiance: 5, location: 5, price: 5, coffee: 5, food: 5, service: 5 });
    expect(weightedScore(s, weights({ coffee: 10 }))).toBe(5);
  });
});

describe("averageScores", () => {
  it("averages each category across raters independently", () => {
    const a = scores({ coffee: 5, food: 3 });
    const b = scores({ coffee: 4, food: 4 });
    expect(averageScores([a, b])).toMatchObject({ coffee: 4.5, food: 3.5 });
  });

  it("returns null for no ratings", () => {
    expect(averageScores([])).toBe(null);
  });

  it("returns the rating itself when there is only one", () => {
    const only = scores({ coffee: 3.25 });
    expect(averageScores([only])).toEqual(only);
  });
});

describe("weighting is a lens, not a mutation", () => {
  it("does not modify the scores or weights it is given", () => {
    const s = scores({ coffee: 5 });
    const w = weights({ coffee: 2 });
    const sBefore = { ...s };
    const wBefore = { ...w };
    weightedScore(s, w);
    expect(s).toEqual(sBefore);
    expect(w).toEqual(wBefore);
  });

  it("re-ranks two shops purely by changing weights", () => {
    // Qargo's real numbers: bad coffee, good location.
    const qargo = scores({ ambiance: 2, location: 3.75, price: 3.75, coffee: 1.75, food: 2.75, service: 2.5 });
    // Bad Mother's real numbers: perfect coffee, pricier.
    const badMother = scores({ ambiance: 5, location: 5, price: 3, coffee: 5, food: 3.25, service: 4 });

    const coffeeOnly = weights({ ambiance: 0, location: 0, price: 0, food: 0, service: 0, coffee: 1 });
    expect(weightedScore(badMother, coffeeOnly)!).toBeGreaterThan(weightedScore(qargo, coffeeOnly)!);

    const priceOnly = weights({ ambiance: 0, location: 0, coffee: 0, food: 0, service: 0, price: 1 });
    expect(weightedScore(qargo, priceOnly)!).toBeGreaterThan(weightedScore(badMother, priceOnly)!);
  });
});
