import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { HEADLINES } from "./headlines";
import { parseNotes } from "./parse-notes";

const shops = parseNotes(readFileSync(join(process.cwd(), "..", "coffee_notes.txt"), "utf8"));

describe("HEADLINES", () => {
  it("has an entry for every shop", () => {
    const missing = shops.filter((s) => !HEADLINES[s.slug]).map((s) => s.name);
    expect(missing).toEqual([]);
  });

  // A typo'd slug is invisible at runtime — the headline just silently never shows.
  it("has no entry pointing at a shop that doesn't exist", () => {
    const slugs = new Set(shops.map((s) => s.slug));
    const orphans = Object.keys(HEADLINES).filter((slug) => !slugs.has(slug));
    expect(orphans).toEqual([]);
  });

  it("keeps every headline short enough for one line and within the column limit", () => {
    for (const [slug, headline] of Object.entries(HEADLINES)) {
      expect(headline.length, slug).toBeLessThanOrEqual(120);
      expect(headline.trim(), slug).toBe(headline);
    }
  });
});
