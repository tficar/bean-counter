import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseNotes, slugify } from "./parse-notes";

const NOTES_PATH = join(process.cwd(), "..", "coffee_notes.txt");

describe("slugify", () => {
  it("strips curly apostrophes", () => {
    expect(slugify("Rose’s")).toBe("roses");
    expect(slugify("Perry’s Porch")).toBe("perrys-porch");
  });

  it("strips parentheses", () => {
    expect(slugify("Black Crow (Central)")).toBe("black-crow-central");
  });

  it("collapses runs of punctuation into a single hyphen", () => {
    expect(slugify("Pour & Decor")).toBe("pour-decor");
  });
});

describe("parseNotes", () => {
  const oneShop = `Qargo

Too bright

Great WiFi (500/35)

Final ratings

Tristan

Ambiance - 2

Location - 3.75

Price - 3.75

Coffee - 1.75

Food - 2.75

Service - 2.5

Kristin

Ambiance - 2.25

Location - 4.5

Price - 2.5

Coffee - 2

Food - 1.5

Service - 2
`;

  it("reads a shop name, its notes, and both raters", () => {
    const shops = parseNotes(oneShop);
    expect(shops).toHaveLength(1);
    expect(shops[0].name).toBe("Qargo");
    expect(shops[0].noteLines).toEqual(["Too bright", "Great WiFi (500/35)"]);
    expect(shops[0].ratings.map((r) => r.rater)).toEqual(["Tristan", "Kristin"]);
  });

  it("preserves quarter-point precision exactly", () => {
    const [qargo] = parseNotes(oneShop);
    expect(qargo.ratings[0].scores).toEqual({
      ambiance: 2,
      location: 3.75,
      price: 3.75,
      coffee: 1.75,
      food: 2.75,
      service: 2.5,
    });
  });

  it("does not mistake the 'Final ratings' header for a shop or a rater", () => {
    const shops = parseNotes(oneShop);
    expect(shops.map((s) => s.name)).not.toContain("Final ratings");
    expect(shops[0].noteLines).not.toContain("Final ratings");
    expect(shops[0].ratings.map((r) => r.rater)).not.toContain("Final ratings");
  });

  it("handles a shop with no 'Final ratings' header at all", () => {
    const withoutHeader = oneShop.replace("Final ratings\n\n", "");
    const shops = parseNotes(withoutHeader);
    expect(shops).toHaveLength(1);
    expect(shops[0].name).toBe("Qargo");
    expect(shops[0].ratings).toHaveLength(2);
  });

  it("tolerates the stray double space in 'Food -  3.25'", () => {
    const shops = parseNotes(oneShop.replace("Food - 1.5", "Food -  1.5"));
    expect(shops[0].ratings[1].scores.food).toBe(1.5);
  });

  it("keeps a note line that contains a hyphen out of the scores", () => {
    const withHyphenNote = oneShop.replace(
      "Too bright",
      "Croissant good - buttery not that poofy",
    );
    const shops = parseNotes(withHyphenNote);
    expect(shops[0].noteLines).toContain("Croissant good - buttery not that poofy");
    expect(Object.keys(shops[0].ratings[0].scores)).toHaveLength(6);
  });

  it("normalizes curly apostrophes in names but keeps the name readable", () => {
    const shops = parseNotes(oneShop.replace("Qargo", "Rose’s"));
    expect(shops[0].name).toBe("Rose's");
    expect(shops[0].slug).toBe("roses");
  });

  it("rejects a score above 5", () => {
    expect(() => parseNotes(oneShop.replace("Ambiance - 2\n", "Ambiance - 7\n"))).toThrow(
      /between 0 and 5/i,
    );
  });

  it("rejects a score that is not a quarter point", () => {
    expect(() => parseNotes(oneShop.replace("Location - 3.75", "Location - 3.3"))).toThrow(
      /quarter/i,
    );
  });

  it("rejects a rater block missing a category", () => {
    expect(() => parseNotes(oneShop.replace("Food - 2.75\n\n", ""))).toThrow(/food/i);
  });
});

describe("parseNotes against the real coffee_notes.txt", () => {
  const shops = parseNotes(readFileSync(NOTES_PATH, "utf8"));

  it("finds all 13 shops in source order", () => {
    expect(shops.map((s) => s.name)).toEqual([
      "Qargo",
      "Perry's Porch",
      "Bad Mother",
      "Daycation",
      "Blush",
      "Black Crow (Central)",
      "Craft Kafe",
      "Pour & Decor",
      "The Scott",
      "Gypsy Souls",
      "Seven C Music & Coffee",
      "Cafe Clementine",
      "Rose's",
    ]);
  });

  it("gives every shop exactly two raters and 26 ratings total", () => {
    for (const shop of shops) {
      expect(shop.ratings.map((r) => r.rater), shop.name).toEqual(["Tristan", "Kristin"]);
    }
    expect(shops.flatMap((s) => s.ratings)).toHaveLength(26);
  });

  it("produces a unique slug per shop", () => {
    const slugs = shops.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("gives every rating all six categories in range", () => {
    for (const shop of shops) {
      for (const rating of shop.ratings) {
        expect(Object.keys(rating.scores).sort(), `${shop.name}/${rating.rater}`).toEqual([
          "ambiance",
          "coffee",
          "food",
          "location",
          "price",
          "service",
        ]);
        for (const value of Object.values(rating.scores)) {
          expect(value).toBeGreaterThanOrEqual(0);
          expect(value).toBeLessThanOrEqual(5);
        }
      }
    }
  });

  it("reads the double-spaced 'Food -  3.25' under Kristin at Perry's Porch", () => {
    const perrys = shops.find((s) => s.name === "Perry's Porch")!;
    expect(perrys.ratings[1].scores.food).toBe(3.25);
  });

  it("keeps Tristan's pastry commentary verbatim", () => {
    const qargo = shops.find((s) => s.name === "Qargo")!;
    expect(qargo.noteLines).toContain("Croissant good - buttery not that poofy");
  });

  it("gives every shop at least one note line", () => {
    for (const shop of shops) {
      expect(shop.noteLines.length, shop.name).toBeGreaterThan(0);
    }
  });
});
