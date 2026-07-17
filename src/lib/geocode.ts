import "server-only";

/**
 * Address → coordinates via Nominatim (OpenStreetMap): free, no key, rate-limited to
 * ~1 req/sec, requires a User-Agent. Server-only.
 *
 * Returns null on no match or any failure — a submitted shop should still save with
 * its address even when the pin can't be placed, rather than lose the submission.
 */
export async function geocodeAddress(address: string): Promise<{ lat: number; lng: number } | null> {
  const query = address.trim();
  if (!query) return null;

  try {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", query);
    url.searchParams.set("format", "json");
    url.searchParams.set("limit", "1");
    url.searchParams.set("countrycodes", "us");

    const res = await fetch(url, {
      headers: { "User-Agent": "bean-counter/1.0 (personal coffee app)" },
      // Don't let a slow geocoder hang the submit.
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;

    const hits = (await res.json()) as { lat: string; lon: string }[];
    if (hits.length === 0) return null;

    const lat = Number(hits[0].lat);
    const lng = Number(hits[0].lon);
    return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
  } catch {
    return null;
  }
}
