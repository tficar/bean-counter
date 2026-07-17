import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { extractAmenities } from "../src/lib/amenities";
import { parseNotes } from "../src/lib/parse-notes";

/**
 * Loads coffee_notes.txt into Supabase. Idempotent — re-running updates in place
 * rather than duplicating, so it is safe to re-run after fixing a note.
 *
 * Uses the service role key, which bypasses RLS. Nothing in src/ may import this.
 * Run: npm run seed
 */

const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
const serviceKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");
const raterEmails: Record<string, string> = {
  Tristan: requireEnv("SEED_TRISTAN_EMAIL"),
  Kristin: requireEnv("SEED_KRISTIN_EMAIL"),
};
// Tristan's account moderates shop submissions.
const ADMIN_RATER = "Tristan";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}. Copy .env.local.example to .env.local and fill it in.`);
  }
  return value;
}

const db = createClient(url, serviceKey, { auth: { persistSession: false } });

/** Returns the auth user id for an email, creating the account if it's new. */
async function ensureUser(displayName: string, email: string): Promise<string> {
  const { data: created, error } = await db.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { display_name: displayName },
  });

  if (created?.user) {
    console.log(`  created account for ${displayName} <${email}>`);
    return created.user.id;
  }

  // Already exists — find it rather than failing, so the seed stays re-runnable.
  const { data: list, error: listError } = await db.auth.admin.listUsers({ perPage: 1000 });
  if (listError) throw listError;

  const existing = list.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
  if (!existing) throw error ?? new Error(`Could not create or find ${email}`);

  console.log(`  reusing account for ${displayName} <${email}>`);
  return existing.id;
}

async function main() {
  const notesPath = join(process.cwd(), "..", "coffee_notes.txt");
  const shops = parseNotes(readFileSync(notesPath, "utf8"));
  console.log(`Parsed ${shops.length} shops, ${shops.flatMap((s) => s.ratings).length} ratings.\n`);

  console.log("Accounts:");
  const userIds: Record<string, string> = {};
  for (const [name, email] of Object.entries(raterEmails)) {
    userIds[name] = await ensureUser(name, email);
    const { error } = await db
      .from("profiles")
      .update({ display_name: name, is_admin: name === ADMIN_RATER })
      .eq("id", userIds[name]);
    if (error) throw error;
  }

  console.log("\nShops:");
  for (const shop of shops) {
    const { amenities, remainingNotes } = extractAmenities(shop.noteLines);

    const { data: row, error } = await db
      .from("shops")
      .upsert(
        {
          name: shop.name,
          slug: shop.slug,
          status: "published",
          submitted_by: userIds[ADMIN_RATER],
          has_wifi: amenities.hasWifi,
          wifi_down: amenities.wifiDown,
          wifi_up: amenities.wifiUp,
          outdoor_seating: amenities.outdoorSeating,
          water_access: amenities.waterAccess,
          food_selection: amenities.foodSelection,
          notes: remainingNotes,
        },
        // Slug is the stable identity across re-runs; ids are generated.
        { onConflict: "slug" },
      )
      .select("id")
      .single();
    if (error) throw error;

    for (const rating of shop.ratings) {
      const userId = userIds[rating.rater];
      if (!userId) throw new Error(`${shop.name}: no account configured for "${rating.rater}"`);

      const { error: ratingError } = await db
        .from("ratings")
        .upsert({ shop_id: row.id, user_id: userId, ...rating.scores }, { onConflict: "shop_id,user_id" });
      if (ratingError) throw ratingError;
    }

    console.log(`  ${shop.name} (${shop.ratings.length} ratings)`);
  }

  console.log("\nDone. Addresses are still empty — add them in the app or the dashboard.");
}

main().catch((error) => {
  console.error("\nSeed failed:", error.message ?? error);
  process.exit(1);
});
