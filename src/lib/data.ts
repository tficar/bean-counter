import { HEADLINES } from "./headlines";
import { createClient } from "./supabase/server";
import type { Amenities, CategoryScores, DayHours } from "./types";

/**
 * The read side of the app.
 *
 * Runs as the signed-in user, so RLS decides what comes back — there is no filtering
 * by hand here beyond narrowing the list to published shops. Headlines are joined in
 * from src/lib/headlines.ts rather than stored, so the file stays the only source.
 */

export type Rating = {
  userId: string;
  rater: string;
  scores: CategoryScores;
  note: string | null;
};

export type Shop = {
  id: string;
  name: string;
  slug: string;
  headline: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  hours: DayHours[] | null;
  amenities: Amenities;
  notes: string[];
  ratings: Rating[];
};

const SHOP_FIELDS = `
  id, name, slug, address, lat, lng, hours,
  has_wifi, wifi_down, wifi_up, outdoor_seating, water_access, food_selection, notes,
  ratings ( user_id, ambiance, location, price, coffee, food, service, note, created_at,
            profiles ( display_name ) )
`;

type Row = {
  id: string;
  name: string;
  slug: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  hours: DayHours[] | null;
  has_wifi: boolean | null;
  wifi_down: number | null;
  wifi_up: number | null;
  outdoor_seating: boolean | null;
  water_access: Amenities["waterAccess"];
  food_selection: string | null;
  notes: string[] | null;
  ratings: {
    user_id: string;
    ambiance: number;
    location: number;
    price: number;
    coffee: number;
    food: number;
    service: number;
    note: string | null;
    created_at: string;
    profiles: { display_name: string } | null;
  }[];
};

function toShop(row: Row): Shop {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    headline: HEADLINES[row.slug] ?? null,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    hours: row.hours,
    amenities: {
      hasWifi: row.has_wifi,
      wifiDown: row.wifi_down,
      wifiUp: row.wifi_up,
      outdoorSeating: row.outdoor_seating,
      waterAccess: row.water_access,
      foodSelection: row.food_selection,
    },
    notes: row.notes ?? [],
    ratings: row.ratings
      // Oldest first, so Tristan and Kristin's history stays above newer friends.
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((r) => ({
        userId: r.user_id,
        rater: r.profiles?.display_name ?? "Someone",
        note: r.note,
        scores: {
          ambiance: Number(r.ambiance),
          location: Number(r.location),
          price: Number(r.price),
          coffee: Number(r.coffee),
          food: Number(r.food),
          service: Number(r.service),
        },
      })),
  };
}

export async function getShops(): Promise<Shop[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("shops")
    .select(SHOP_FIELDS)
    .eq("status", "published")
    .order("name");

  if (error) throw new Error(`Loading shops failed: ${error.message}`);
  return (data as unknown as Row[]).map(toShop);
}

export async function getShop(slug: string): Promise<Shop | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("shops").select(SHOP_FIELDS).eq("slug", slug).maybeSingle();

  if (error) throw new Error(`Loading ${slug} failed: ${error.message}`);
  return data ? toShop(data as unknown as Row) : null;
}
