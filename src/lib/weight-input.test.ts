import { describe, expect, it } from "vitest";
import { parseWeights } from "./weight-input";
import { DEFAULT_WEIGHTS } from "./types";

const valid = { ambiance: 1, location: 0, price: 2.5, coffee: 5, food: 1, service: 0.5 };

describe("parseWeights", () => {
  it("accepts the six weights", () => {
    expect(parseWeights(valid)).toEqual({ ok: true, weights: valid });
  });

  it("accepts numeric strings, since a form sends strings", () => {
    const result = parseWeights({ ...valid, coffee: "3.5" });
    expect(result).toMatchObject({ ok: true });
    if (result.ok) expect(result.weights.coffee).toBe(3.5);
  });

  it("accepts the default weighting", () => {
    expect(parseWeights(DEFAULT_WEIGHTS)).toMatchObject({ ok: true });
  });

  it("accepts all-zero (a valid, if useless, lens) without dividing anything", () => {
    const zero = { ambiance: 0, location: 0, price: 0, coffee: 0, food: 0, service: 0 };
    expect(parseWeights(zero)).toMatchObject({ ok: true });
  });

  it("rejects a weight above 5, matching the DB check constraint", () => {
    expect(parseWeights({ ...valid, coffee: 6 })).toMatchObject({ ok: false });
  });

  it("rejects a negative weight", () => {
    expect(parseWeights({ ...valid, coffee: -1 })).toMatchObject({ ok: false });
  });

  it("rejects a missing category", () => {
    const { coffee, ...missing } = valid;
    void coffee;
    expect(parseWeights(missing)).toMatchObject({ ok: false });
  });

  it("rejects junk a Number() would coerce to zero", () => {
    expect(parseWeights({ ...valid, coffee: "" })).toMatchObject({ ok: false });
    expect(parseWeights({ ...valid, coffee: "abc" })).toMatchObject({ ok: false });
    expect(parseWeights({ ...valid, coffee: NaN })).toMatchObject({ ok: false });
  });

  it("ignores extra keys rather than storing them", () => {
    const result = parseWeights({ ...valid, is_admin: true });
    expect(result).toMatchObject({ ok: true });
    if (result.ok) expect(Object.keys(result.weights).sort()).toEqual([
      "ambiance",
      "coffee",
      "food",
      "location",
      "price",
      "service",
    ]);
  });
});
