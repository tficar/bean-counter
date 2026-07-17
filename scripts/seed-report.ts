import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { extractAmenities } from "../src/lib/amenities";
import { parseNotes } from "../src/lib/parse-notes";

/**
 * Renders what the parser and amenity extractor made of coffee_notes.txt, so the
 * guesses can be reviewed before any of it reaches the database.
 * Run: npm run seed:report
 */

const NOTES = join(process.cwd(), "..", "coffee_notes.txt");
const OUT = join(process.cwd(), "seed-report.txt");

const shops = parseNotes(readFileSync(NOTES, "utf8"));
const out: string[] = [];

out.push("SEED REPORT — what coffee_notes.txt becomes");
out.push("=".repeat(70));
out.push("");
out.push(`${shops.length} shops, ${shops.flatMap((s) => s.ratings).length} ratings.`);
out.push("");
out.push("For each note line below:");
out.push("  ->  became structured amenity data (dropped as a note)");
out.push("  +>  became amenity data AND stayed a note (field couldn't hold all of it)");
out.push("  .   stayed a freeform note, untouched");
out.push("");
out.push("Check the -> lines especially. Those are the guesses.");
out.push("");

for (const shop of shops) {
  const { amenities, mappings } = extractAmenities(shop.noteLines);

  out.push("");
  out.push("-".repeat(70));
  out.push(shop.name);
  out.push("-".repeat(70));

  out.push("");
  out.push("  Amenities:");
  const wifi =
    amenities.hasWifi === null
      ? "not mentioned"
      : amenities.hasWifi === false
        ? "none"
        : amenities.wifiDown === null
          ? "yes, speed unrecorded"
          : `${amenities.wifiDown}/${amenities.wifiUp} Mbps`;
  const show = (v: boolean | string | null) =>
    v === null ? "not mentioned" : v === true ? "yes" : v === false ? "no" : v;
  out.push(`    wifi           ${wifi}`);
  out.push(`    outdoor seat   ${show(amenities.outdoorSeating)}`);
  out.push(`    water          ${show(amenities.waterAccess)}`);
  out.push(`    food           ${show(amenities.foodSelection)}`);

  out.push("");
  out.push("  Note lines:");
  for (const m of mappings) {
    const marker = m.fields.length === 0 ? "." : m.keptAsNote ? "+>" : "->";
    const detail = m.fields.length > 0 ? `   [${m.fields.join(", ")}]` : "";
    out.push(`    ${marker.padEnd(3)} ${m.line}${detail}`);
  }

  out.push("");
  out.push("  Ratings:");
  for (const r of shop.ratings) {
    const s = r.scores;
    out.push(
      `    ${r.rater.padEnd(8)} ambiance ${s.ambiance}  location ${s.location}  price ${s.price}  ` +
        `coffee ${s.coffee}  food ${s.food}  service ${s.service}`,
    );
  }
}

writeFileSync(OUT, out.join("\n") + "\n", "utf8");
console.log(`Wrote ${OUT}`);
