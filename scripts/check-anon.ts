import { createClient } from "@supabase/supabase-js";

// Deliberately the anon key: this is exactly what a signed-out visitor holds.
const anon = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  { auth: { persistSession: false } },
);

async function main() {
  const shops = await anon.from("shops").select("name, status").eq("status", "published");
  console.log("anon can read published shops:", shops.data?.length ?? `FAILED — ${shops.error?.message}`);

  const ratings = await anon.from("ratings").select("id", { count: "exact", head: true });
  console.log("anon can read ratings:", ratings.count ?? `FAILED — ${ratings.error?.message}`);

  const names = await anon.from("profiles").select("display_name");
  console.log("anon can read display names:", JSON.stringify(names.data) ?? names.error?.message);

  // Must fail: weights are private to the account that owns them.
  const weights = await anon.from("profiles").select("weights");
  console.log("anon reading weights:", weights.error ? `BLOCKED (${weights.error.message})` : `LEAKED! ${JSON.stringify(weights.data)}`);

  const admin = await anon.from("profiles").select("is_admin");
  console.log("anon reading is_admin:", admin.error ? "BLOCKED" : `LEAKED! ${JSON.stringify(admin.data)}`);

  // Must fail: signed-out visitors cannot write.
  const write = await anon.from("shops").insert({ name: "Injected", slug: "injected-test" });
  console.log("anon inserting a shop:", write.error ? "BLOCKED" : "LEAKED! insert succeeded");

  const rate = await anon.from("ratings").insert({
    shop_id: "00000000-0000-0000-0000-000000000000", user_id: "00000000-0000-0000-0000-000000000000",
    ambiance: 5, location: 5, price: 5, coffee: 5, food: 5, service: 5,
  });
  console.log("anon inserting a rating:", rate.error ? "BLOCKED" : "LEAKED! insert succeeded");
}

main().catch((e) => { console.error(e); process.exit(1); });
