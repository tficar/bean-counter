import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { extractAmenities } from "./amenities";
import { parseNotes } from "./parse-notes";

const shops = parseNotes(readFileSync(join(process.cwd(), "..", "coffee_notes.txt"), "utf8"));
const forShop = (name: string) =>
  extractAmenities(shops.find((s) => s.name === name)!.noteLines);

describe("wifi", () => {
  it("reads down and up speeds out of the parenthetical", () => {
    const { amenities } = extractAmenities(["Great WiFi (500/35)"]);
    expect(amenities).toMatchObject({ hasWifi: true, wifiDown: 500, wifiUp: 35 });
  });

  it("reads speeds when the line says 'WiFi speed'", () => {
    const { amenities } = extractAmenities(["Average WiFi speed (90/4)"]);
    expect(amenities).toMatchObject({ hasWifi: true, wifiDown: 90, wifiUp: 4 });
  });

  it("distinguishes no wifi from unrecorded speed", () => {
    expect(extractAmenities(["No Wifi"]).amenities).toMatchObject({
      hasWifi: false,
      wifiDown: null,
    });
    expect(extractAmenities(["Great WiFi"]).amenities).toMatchObject({
      hasWifi: true,
      wifiDown: null,
    });
    expect(extractAmenities(["Small space"]).amenities).toMatchObject({
      hasWifi: null,
      wifiDown: null,
    });
  });

  it("keeps a wifi line with no numbers as a note, since only the adjective carries meaning", () => {
    const { amenities, remainingNotes } = extractAmenities(["Great WiFi"]);
    expect(amenities.hasWifi).toBe(true);
    expect(remainingNotes).toEqual(["Great WiFi"]);
  });

  it("drops a wifi line once the numbers capture it", () => {
    expect(extractAmenities(["Great WiFi (500/35)"]).remainingNotes).toEqual([]);
    expect(extractAmenities(["No Wifi"]).remainingNotes).toEqual([]);
  });
});

describe("outdoor seating", () => {
  it("reads yes and no, including the 'outside' wording", () => {
    expect(extractAmenities(["Outdoor seating"]).amenities.outdoorSeating).toBe(true);
    expect(extractAmenities(["No outside seating"]).amenities.outdoorSeating).toBe(false);
    expect(extractAmenities(["No outdoor seating"]).amenities.outdoorSeating).toBe(false);
  });

  it("stays null when the notes never mention it", () => {
    expect(extractAmenities(["Small space"]).amenities.outdoorSeating).toBe(null);
  });

  it("keeps the extra detail in 'Outdoor seating with water view' as a note", () => {
    const { amenities, remainingNotes } = extractAmenities(["Outdoor seating with water view"]);
    expect(amenities.outdoorSeating).toBe(true);
    expect(remainingNotes).toEqual(["Outdoor seating with water view"]);
  });
});

describe("water access", () => {
  it("reads each phrasing", () => {
    expect(extractAmenities(["Water station"]).amenities.waterAccess).toBe("station");
    expect(extractAmenities(["Water behind counter"]).amenities.waterAccess).toBe("behind_counter");
    expect(extractAmenities(["Water cups behind counter"]).amenities.waterAccess).toBe(
      "behind_counter",
    );
    expect(extractAmenities(["Water fountains"]).amenities.waterAccess).toBe("fountain");
  });

  it("treats 'Water station behind counter' as behind the counter, not self-serve", () => {
    expect(extractAmenities(["Water station behind counter"]).amenities.waterAccess).toBe(
      "behind_counter",
    );
  });

  it("does not read a water view as water access", () => {
    expect(extractAmenities(["Outdoor seating with water view"]).amenities.waterAccess).toBe(null);
  });

  it("leaves 'Water cups good' alone — it says nothing about access", () => {
    const { amenities, remainingNotes } = extractAmenities(["Water cups good"]);
    expect(amenities.waterAccess).toBe(null);
    expect(remainingNotes).toEqual(["Water cups good"]);
  });
});

describe("food selection", () => {
  it("lifts selection statements", () => {
    expect(extractAmenities(["Pastries only"]).amenities.foodSelection).toBe("Pastries only");
    expect(extractAmenities(["Full menu"]).amenities.foodSelection).toBe("Full menu");
    expect(extractAmenities(["Good food selection"]).amenities.foodSelection).toBe(
      "Good food selection",
    );
    expect(extractAmenities(["Has sandwiches"]).amenities.foodSelection).toBe("Has sandwiches");
  });

  it("joins multiple selection lines rather than letting one win", () => {
    expect(
      extractAmenities(["Good food selection", "Okay pastry selection, too many vegan"]).amenities
        .foodSelection,
    ).toBe("Good food selection; Okay pastry selection, too many vegan");
  });

  it("does not mistake pastry opinions for a selection statement", () => {
    const opinions = ["Croissant good - buttery not that poofy", "Pecan pastry better than croissant"];
    const { amenities, remainingNotes } = extractAmenities(opinions);
    expect(amenities.foodSelection).toBe(null);
    expect(remainingNotes).toEqual(opinions);
  });
});

describe("notes", () => {
  it("keeps unmatched lines verbatim and in order", () => {
    const { remainingNotes } = extractAmenities([
      "Too bright",
      "Water station",
      "Scalding drinks",
      "Too much milk",
    ]);
    expect(remainingNotes).toEqual(["Too bright", "Scalding drinks", "Too much milk"]);
  });

  it("never invents or rewrites a line", () => {
    const { remainingNotes } = extractAmenities(["Cheese danish taste like Sam's club"]);
    expect(remainingNotes).toEqual(["Cheese danish taste like Sam's club"]);
  });
});

describe("against the real notes", () => {
  it("reads Qargo", () => {
    expect(forShop("Qargo").amenities).toEqual({
      hasWifi: true,
      wifiDown: 500,
      wifiUp: 35,
      outdoorSeating: false,
      waterAccess: "behind_counter",
      foodSelection: "Has sandwiches",
    });
  });

  it("reads Black Crow, the only shop with no wifi", () => {
    expect(forShop("Black Crow (Central)").amenities).toMatchObject({
      hasWifi: false,
      wifiDown: null,
      outdoorSeating: true,
      waterAccess: "behind_counter",
    });
  });

  it("reads The Scott's fast wifi", () => {
    expect(forShop("The Scott").amenities).toMatchObject({
      hasWifi: true,
      wifiDown: 200,
      wifiUp: 50,
      outdoorSeating: true,
      waterAccess: "station",
    });
  });

  it("keeps every shop's character notes", () => {
    expect(forShop("Seven C Music & Coffee").remainingNotes).toContain(
      "Unique vibes, in a guitar store",
    );
    expect(forShop("Daycation").remainingNotes).toContain("Japanese inspired");
    expect(forShop("Rose's").remainingNotes).toContain("St Pete Athletic Club");
  });

  it("loses no line — every note either maps to an amenity or survives verbatim", () => {
    for (const shop of shops) {
      const { remainingNotes, mappings } = extractAmenities(shop.noteLines);
      expect(mappings.map((m) => m.line), shop.name).toEqual(shop.noteLines);
      for (const line of shop.noteLines) {
        const mapping = mappings.find((m) => m.line === line)!;
        const survives = remainingNotes.includes(line) || mapping.fields.length > 0;
        expect(survives, `${shop.name}: "${line}" vanished`).toBe(true);
      }
    }
  });
});
