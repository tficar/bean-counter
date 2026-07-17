/**
 * One line per shop, drawn from Tristan's notes.
 *
 * This file is the only source of truth for headlines — there is deliberately no
 * headline column in the database and no way to edit one in the app, so these can
 * never drift or be overwritten by a friend. Joined to shops by slug at render time.
 * To change one: edit here and redeploy. A shop with no entry shows no headline.
 *
 * Written by reading the notes rather than derived by a rule: "most characterful
 * note" isn't something code picks reliably, and the first note is usually the
 * dullest ("Okay prices").
 */
export const HEADLINES: Record<string, string> = {
  qargo: "Too bright, too slow, too much milk.",
  "perrys-porch": "The pecan pastry beats the croissant.",
  "bad-mother": "Faultless coffee in a station house.",
  daycation: "Small, Japanese-inspired, punches above its size.",
  blush: "Real food and good work vibes — if you can live with vegan pastries.",
  "black-crow-central": "Big, breezy, and deliberately offline.",
  "craft-kafe": "Near-perfect on every count except the bill.",
  "pour-decor": "New, clean, and 130 down on the WiFi.",
  "the-scott": "A historic building wired for 200/50.",
  "gypsy-souls": "Proper coffeehouse vibes, and the service to match.",
  "seven-c-music-coffee": "Coffee in a guitar store — huge space, small pastry case.",
  "cafe-clementine": "Museum coffee, a water view, top-notch pastries.",
  roses: "Premium everything, inside the Athletic Club.",
};
