export const CATEGORIES = [
  "ambiance",
  "location",
  "price",
  "coffee",
  "food",
  "service",
] as const;

export type Category = (typeof CATEGORIES)[number];

/** The six scores one person gave one shop. 0-5, quarter-point precision. */
export type CategoryScores = Record<Category, number>;

/** How much a viewer cares about each category. Used only to render, never stored on a rating. */
export type Weights = Record<Category, number>;

export const DEFAULT_WEIGHTS: Weights = {
  ambiance: 1,
  location: 1,
  price: 1,
  coffee: 1,
  food: 1,
  service: 1,
};

export type WaterAccess = "station" | "behind_counter" | "fountain" | "none";

/** One row of opening hours. `hours` is a display string like "7:00 AM – 5:00 PM" or
 *  "Closed" — kept as text, never parsed into machine times. Monday-first in a list. */
export type DayHours = { day: string; hours: string };

/** Every field is nullable: null means the notes never said, which is not the same as "no". */
export type Amenities = {
  /** false is a real answer — Black Crow has no wifi at all. */
  hasWifi: boolean | null;
  wifiDown: number | null;
  wifiUp: number | null;
  outdoorSeating: boolean | null;
  waterAccess: WaterAccess | null;
  /** Descriptive text lifted from the notes, e.g. "Pastries only". Not an enum — the
   *  source lines are too varied to bucket without guessing. */
  foodSelection: string | null;
};

export type ParsedRating = {
  rater: string;
  scores: CategoryScores;
};

export type ParsedShop = {
  name: string;
  slug: string;
  /** Freeform observation lines, verbatim and in source order. */
  noteLines: string[];
  ratings: ParsedRating[];
};
