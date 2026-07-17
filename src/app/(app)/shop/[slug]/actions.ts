"use server";

import { revalidatePath } from "next/cache";
import { parseNote, parseScores } from "@/lib/rating-input";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES } from "@/lib/types";

export type RatingState = { status: "idle" | "saved" | "error"; message?: string };

export async function saveRating(_prev: RatingState, formData: FormData): Promise<RatingState> {
  const supabase = await createClient();

  // Never trust a user_id from the form — take it from the verified session.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: "error", message: "Sign in to rate." };

  const slug = String(formData.get("slug") ?? "");
  const shopId = String(formData.get("shopId") ?? "");
  if (!shopId || !slug) return { status: "error", message: "Something went wrong. Reload and retry." };

  const raw = Object.fromEntries(
    CATEGORIES.map((c) => [c, formData.get(c)?.toString()]),
  ) as Record<string, string | undefined>;

  const parsed = parseScores(raw);
  if (!parsed.ok) return { status: "error", message: parsed.error };

  const { error } = await supabase.from("ratings").upsert(
    {
      shop_id: shopId,
      user_id: user.id,
      ...parsed.scores,
      note: parseNote(formData.get("note")?.toString()),
    },
    // One rating per person per shop: rating again edits rather than stacking.
    { onConflict: "shop_id,user_id" },
  );

  if (error) return { status: "error", message: error.message };

  // The shop page shows the rating; the list re-ranks because of it.
  revalidatePath(`/shop/${slug}`);
  revalidatePath("/");
  return { status: "saved" };
}
