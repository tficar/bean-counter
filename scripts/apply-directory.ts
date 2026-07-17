import { createClient } from "@supabase/supabase-js";
import { DIRECTORY } from "./shop-directory";

/**
 * Geocodes each shop's address and writes address, coordinates, hours (and the one
 * rename) to the shops table. Idempotent — matches on the current slug and updates in
 * place, so it is safe to re-run after fixing an address.
 *
 * Geocoding uses Nominatim (OpenStreetMap): free, no key, but rate-limited to one
 * request per second and requires a User-Agent. A miss is not fatal — the shop still
 * gets its address and hours, just no pin, and shows in the map's "no location" list.
 *
 * Run: npm run apply:directory
 */

const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { persistSession: false } },
);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function geocode(address: string): Promise<{ lat: number; lng: number } | null> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", address);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  url.searchParams.set("countrycodes", "us");

  const res = await fetch(url, {
    headers: { "User-Agent": "bean-counter/1.0 (personal coffee app)" },
  });
  if (!res.ok) throw new Error(`Nominatim ${res.status}`);

  const hits = (await res.json()) as { lat: string; lon: string }[];
  if (hits.length === 0) return null;
  return { lat: Number(hits[0].lat), lng: Number(hits[0].lon) };
}

async function main() {
  const rows: string[] = [];
  let pinned = 0;

  for (const [slug, entry] of Object.entries(DIRECTORY)) {
    let coords: { lat: number; lng: number } | null = null;
    let note = "";
    try {
      coords = await geocode(entry.geocodeAs ?? entry.address);
      if (coords) pinned++;
      else note = "no geocode match";
    } catch (e) {
      note = `geocode failed: ${(e as Error).message}`;
    }

    const update: Record<string, unknown> = {
      address: entry.address,
      lat: coords?.lat ?? null,
      lng: coords?.lng ?? null,
      hours: entry.hours,
    };
    if (entry.rename) {
      update.name = entry.rename.name;
      update.slug = entry.rename.slug;
    }

    // Match the current slug or the renamed one, so a re-run after the rename still
    // finds the row instead of failing.
    const candidates = entry.rename ? [slug, entry.rename.slug] : [slug];
    const { data, error } = await db.from("shops").update(update).in("slug", candidates).select("name");
    if (error) throw new Error(`${slug}: ${error.message}`);
    if (!data || data.length === 0) throw new Error(`${slug}: no shop row matched`);

    const name = data[0].name;
    const pin = coords ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : `— (${note})`;
    rows.push(`  ${name.padEnd(26)} ${pin}`);

    // Nominatim asks for <= 1 request/sec.
    await sleep(1100);
  }

  console.log(`Updated ${Object.keys(DIRECTORY).length} shops, ${pinned} with map pins:\n`);
  console.log(rows.join("\n"));
  if (pinned < Object.keys(DIRECTORY).length) {
    console.log("\nShops without a pin still saved their address + hours; fix the address and re-run.");
  }
}

main().catch((e) => {
  console.error("\napply-directory failed:", e.message ?? e);
  process.exit(1);
});
