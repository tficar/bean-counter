import { describe, expect, it } from "vitest";
import { parseNote, parseScores } from "./rating-input";

const valid = {
  ambiance: "4",
  location: "3.75",
  price: "2.5",
  coffee: "5",
  food: "0",
  service: "4.25",
};

describe("parseScores", () => {
  it("accepts the six categories at quarter-point precision", () => {
    const result = parseScores(valid);
    expect(result).toEqual({
      ok: true,
      scores: { ambiance: 4, location: 3.75, price: 2.5, coffee: 5, food: 0, service: 4.25 },
    });
  });

  it("rejects a score above 5", () => {
    expect(parseScores({ ...valid, coffee: "6" })).toMatchObject({ ok: false });
  });

  it("rejects a negative score", () => {
    expect(parseScores({ ...valid, coffee: "-1" })).toMatchObject({ ok: false });
  });

  it("rejects a score off the quarter-point grid", () => {
    expect(parseScores({ ...valid, coffee: "3.3" })).toMatchObject({ ok: false });
  });

  it("rejects a missing category rather than defaulting it to zero", () => {
    const { coffee, ...missing } = valid;
    void coffee;
    expect(parseScores(missing)).toMatchObject({ ok: false });
  });

  it("rejects junk that Number() would quietly coerce", () => {
    expect(parseScores({ ...valid, coffee: "" })).toMatchObject({ ok: false });
    expect(parseScores({ ...valid, coffee: " " })).toMatchObject({ ok: false });
    expect(parseScores({ ...valid, coffee: "abc" })).toMatchObject({ ok: false });
    expect(parseScores({ ...valid, coffee: "Infinity" })).toMatchObject({ ok: false });
    expect(parseScores({ ...valid, coffee: "NaN" })).toMatchObject({ ok: false });
  });

  it("names the offending category so the error is actionable", () => {
    const result = parseScores({ ...valid, coffee: "9" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.toLowerCase()).toContain("coffee");
  });

  it("ignores extra fields rather than passing them through to the database", () => {
    const result = parseScores({ ...valid, is_admin: "true", user_id: "someone-else" });
    expect(result.ok).toBe(true);
    if (result.ok) expect(Object.keys(result.scores).sort()).toEqual([
      "ambiance",
      "coffee",
      "food",
      "location",
      "price",
      "service",
    ]);
  });
});

describe("parseNote", () => {
  it("trims and keeps a real note", () => {
    expect(parseNote("  Great cortado.  ")).toBe("Great cortado.");
  });

  it("turns an empty note into null rather than an empty string", () => {
    expect(parseNote("")).toBe(null);
    expect(parseNote("   ")).toBe(null);
    expect(parseNote(undefined)).toBe(null);
  });

  it("truncates a note past the column limit instead of letting the insert fail", () => {
    expect(parseNote("x".repeat(2500))!.length).toBe(2000);
  });
});
