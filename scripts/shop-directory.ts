/**
 * Curated address + hours for the 13 original shops, keyed by their current DB slug.
 *
 * Hand-entered reference data from Tristan, normalized into Monday-first per-day hours.
 * Consumed once by apply-directory.ts, which geocodes the addresses and writes
 * everything to the shops table. After that the database is authoritative (the submit
 * form will collect address + hours for new shops), so this file is a seed, not a
 * live source — re-running the script is idempotent.
 */

import type { DayHours } from "../src/lib/types";

export type { DayHours };

export type DirectoryEntry = {
  address: string;
  /** Query to geocode with when the display address doesn't resolve. St. Pete's
   *  Dr Martin Luther King Jr St is "9th St N" to Nominatim, and Central Ave has no
   *  N/S. The real address still shows to users; only the lookup uses this. */
  geocodeAs?: string;
  hours: DayHours[];
  /** Set only for a shop being renamed; updates name + slug on the existing row so
   *  its ratings stay attached. */
  rename?: { name: string; slug: string };
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Seven display strings, Monday-first. */
function week(mon: string, tue: string, wed: string, thu: string, fri: string, sat: string, sun: string): DayHours[] {
  return [mon, tue, wed, thu, fri, sat, sun].map((hours, i) => ({ day: DAYS[i], hours }));
}

function everyDay(hours: string): DayHours[] {
  return DAYS.map((day) => ({ day, hours }));
}

const CLOSED = "Closed";

export const DIRECTORY: Record<string, DirectoryEntry> = {
  qargo: {
    address: "924 Central Ave N, St. Petersburg, FL 33705",
    geocodeAs: "924 Central Ave, St. Petersburg, FL",
    hours: week(
      "8:00 AM – 6:00 PM",
      "8:00 AM – 6:00 PM",
      "8:00 AM – 6:00 PM",
      "8:00 AM – 6:00 PM",
      "7:00 AM – 7:00 PM",
      "7:00 AM – 7:00 PM",
      "8:00 AM – 6:00 PM",
    ),
  },
  "perrys-porch": {
    address: "335 2nd Ave NE, St. Petersburg, FL 33701",
    hours: everyDay("7:00 – 11:00 AM"),
  },
  "bad-mother": {
    address: "260 1st Ave S, St. Petersburg, FL 33701",
    hours: week(
      "7:30 AM – 4:00 PM",
      "7:30 AM – 4:00 PM",
      "7:30 AM – 4:00 PM",
      "7:30 AM – 4:00 PM",
      "7:30 AM – 4:00 PM",
      "8:30 AM – 4:00 PM",
      "8:30 AM – 4:00 PM",
    ),
  },
  daycation: {
    address: "189 Dr Martin Luther King Jr St N, St. Petersburg, FL 33701",
    geocodeAs: "189 9th St N, St. Petersburg, FL 33701",
    hours: week(
      "8:00 AM – 3:00 PM",
      "8:00 AM – 3:00 PM",
      "8:00 AM – 3:00 PM",
      "8:00 AM – 3:00 PM",
      "8:00 AM – 3:00 PM",
      "9:00 AM – 3:00 PM",
      "9:00 AM – 3:00 PM",
    ),
  },
  blush: {
    address: "2382 Dr Martin Luther King Jr St N, St. Petersburg, FL 33704",
    geocodeAs: "2382 9th St N, St. Petersburg, FL 33704",
    hours: week(
      CLOSED,
      "7:00 AM – 5:00 PM",
      "7:00 AM – 5:00 PM",
      "7:00 AM – 5:00 PM",
      "7:00 AM – 5:00 PM",
      "8:00 AM – 5:00 PM",
      "8:00 AM – 3:00 PM",
    ),
  },
  "black-crow-central": {
    address: "2157 1st Ave S, St. Petersburg, FL 33712",
    hours: week(
      "7:00 AM – 4:00 PM",
      "7:00 AM – 4:00 PM",
      "7:00 AM – 4:00 PM",
      "7:00 AM – 4:00 PM",
      "7:00 AM – 4:00 PM",
      "7:00 AM – 5:00 PM",
      "7:00 AM – 5:00 PM",
    ),
  },
  "craft-kafe": {
    address: "200 Central Ave, St. Petersburg, FL 33701",
    hours: week(
      "7:00 AM – 5:00 PM",
      "7:00 AM – 5:00 PM",
      "7:00 AM – 5:00 PM",
      "7:00 AM – 5:00 PM",
      "7:00 AM – 5:00 PM",
      "8:00 AM – 5:00 PM",
      "8:00 AM – 5:00 PM",
    ),
  },
  "pour-decor": {
    address: "2210 Central Ave, St. Petersburg, FL 33712",
    hours: week(
      "8:00 AM – 2:00 PM",
      "8:00 AM – 2:00 PM",
      "8:00 AM – 2:00 PM",
      "8:00 AM – 5:00 PM",
      "8:00 AM – 5:00 PM",
      "9:00 AM – 4:00 PM",
      CLOSED,
    ),
  },
  "the-scott": {
    address: "253 2nd Ave N, St. Petersburg, FL 33701",
    hours: everyDay("8:00 AM – 10:00 PM"),
  },
  "gypsy-souls": {
    address: "515 Dr Martin Luther King Jr St N, St. Petersburg, FL 33701",
    geocodeAs: "515 9th St N, St. Petersburg, FL 33701",
    hours: week(
      "7:00 AM – 2:00 PM",
      "7:00 AM – 2:00 PM",
      "7:00 AM – 2:00 PM",
      "7:00 AM – 2:00 PM",
      "7:00 AM – 2:00 PM",
      "7:00 AM – 2:00 PM",
      "8:00 AM – 2:00 PM",
    ),
  },
  "steven-c": {
    address: "535 22nd St S, St. Petersburg, FL 33712",
    rename: { name: "Seven C Music & Coffee", slug: "seven-c-music-coffee" },
    hours: week(
      CLOSED,
      "9:00 AM – 6:00 PM",
      "9:00 AM – 6:00 PM",
      "9:00 AM – 6:00 PM",
      "9:00 AM – 6:00 PM",
      "9:00 AM – 3:00 PM",
      CLOSED,
    ),
  },
  "cafe-clementine": {
    address: "255 Beach Dr NE, St. Petersburg, FL 33701",
    hours: week(
      CLOSED,
      "9:00 AM – 3:00 PM",
      "9:00 AM – 3:00 PM",
      "9:00 AM – 3:00 PM, 5:00 – 8:00 PM",
      "9:00 AM – 3:00 PM",
      "9:00 AM – 3:00 PM",
      "9:00 AM – 3:00 PM",
    ),
  },
  roses: {
    address: "1234 Central Ave, St. Petersburg, FL 33705",
    hours: week(
      "6:30 AM – 3:00 PM",
      "6:30 AM – 3:00 PM",
      "6:30 AM – 3:00 PM",
      "6:30 AM – 3:00 PM",
      "6:30 AM – 6:00 PM",
      "6:30 AM – 6:00 PM",
      "6:30 AM – 3:00 PM",
    ),
  },
};
