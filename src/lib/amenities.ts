import type { Amenities, WaterAccess } from "./types";

/**
 * Lifts recurring facts out of the freeform note lines.
 *
 * This is deliberately conservative and definitely lossy: a line only becomes an
 * amenity when the pattern is unambiguous, and anything else survives verbatim in
 * remainingNotes. When a structured field captures a line completely the line is
 * dropped; when it captures only part of it ("Outdoor seating with water view",
 * "Great WiFi" — where the adjective is the only signal) the line is kept as a note
 * too. Every decision is recorded in `mappings` for the seed report, so the guesses
 * are reviewable instead of silent.
 */

export type LineMapping = {
  line: string;
  /** Amenity fields this line set. Empty means it stayed a note. */
  fields: string[];
  /** True when the line was also kept in remainingNotes. */
  keptAsNote: boolean;
};

export type ExtractionResult = {
  amenities: Amenities;
  remainingNotes: string[];
  mappings: LineMapping[];
};

const NO_WIFI = /\bno\s+wi-?fi\b/i;
const WIFI = /\bwi-?fi\b/i;
const WIFI_SPEEDS = /\(\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*\)/;

const NO_OUTDOOR_SEATING = /\bno\s+(?:outdoor|outside)\s+seating\b/i;
const OUTDOOR_SEATING = /\b(?:outdoor|outside)\s+seating\b/i;
/** Anything past a bare "Outdoor seating" is detail the field cannot hold. */
const BARE_OUTDOOR_SEATING = /^(?:no\s+)?(?:outdoor|outside)\s+seating$/i;

// Order matters: "Water station behind counter" is behind the counter, not self-serve.
const WATER_PATTERNS: ReadonlyArray<[RegExp, WaterAccess]> = [
  [/\bwater\b.*\bbehind\s+(?:the\s+)?counter\b/i, "behind_counter"],
  [/\bwater\s+fountains?\b/i, "fountain"],
  [/\bwater\s+station\b/i, "station"],
  [/\bno\s+water\b/i, "none"],
];

const FOOD_SELECTION = [
  /\b(?:food|pastry|pastries)\s+selection\b/i,
  /^pastries\s+only$/i,
  /^full\s+menu$/i,
  /\b(?:has|no)\s+sandwiches\b/i,
];

export function extractAmenities(noteLines: string[]): ExtractionResult {
  const amenities: Amenities = {
    hasWifi: null,
    wifiDown: null,
    wifiUp: null,
    outdoorSeating: null,
    waterAccess: null,
    foodSelection: null,
  };

  const mappings: LineMapping[] = [];
  const remainingNotes: string[] = [];
  const foodLines: string[] = [];

  for (const line of noteLines) {
    const fields: string[] = [];
    // A line is only fully consumed when every fact in it landed in a field.
    let fullyCaptured = false;

    if (NO_WIFI.test(line)) {
      amenities.hasWifi = false;
      fields.push("hasWifi=false");
      fullyCaptured = true;
    } else if (WIFI.test(line)) {
      amenities.hasWifi = true;
      fields.push("hasWifi=true");
      const speeds = line.match(WIFI_SPEEDS);
      if (speeds) {
        amenities.wifiDown = Number(speeds[1]);
        amenities.wifiUp = Number(speeds[2]);
        fields.push(`wifiDown=${amenities.wifiDown}`, `wifiUp=${amenities.wifiUp}`);
        fullyCaptured = true;
      }
      // Without numbers the adjective ("Great", "Average") is the only signal,
      // so the line stays a note.
    }

    if (NO_OUTDOOR_SEATING.test(line)) {
      amenities.outdoorSeating = false;
      fields.push("outdoorSeating=false");
      fullyCaptured = BARE_OUTDOOR_SEATING.test(line);
    } else if (OUTDOOR_SEATING.test(line)) {
      amenities.outdoorSeating = true;
      fields.push("outdoorSeating=true");
      fullyCaptured = BARE_OUTDOOR_SEATING.test(line);
    }

    for (const [pattern, value] of WATER_PATTERNS) {
      if (pattern.test(line)) {
        amenities.waterAccess = value;
        fields.push(`waterAccess=${value}`);
        fullyCaptured = true;
        break;
      }
    }

    if (FOOD_SELECTION.some((pattern) => pattern.test(line))) {
      foodLines.push(line);
      fields.push("foodSelection");
      fullyCaptured = true;
    }

    const keptAsNote = fields.length === 0 || !fullyCaptured;
    if (keptAsNote) remainingNotes.push(line);
    mappings.push({ line, fields, keptAsNote });
  }

  if (foodLines.length > 0) amenities.foodSelection = foodLines.join("; ");

  return { amenities, remainingNotes, mappings };
}
