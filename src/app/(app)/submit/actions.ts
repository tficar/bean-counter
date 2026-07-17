"use server";

import { revalidatePath } from "next/cache";
import { geocodeAddress } from "@/lib/geocode";
import { slugify } from "@/lib/parse-notes";
import { parseNote, parseScores } from "@/lib/rating-input";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES } from "@/lib/types";

export type SubmitState = { status: "idle" | "submitted" | "error"; message?: string; name?: string };

export async function submitShop(_prev: SubmitState, formData: FormData): Promise<SubmitState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: "error", message: "Sign in to add a shop." };

  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 80) {
    return { status: "error", message: "Give the shop a name (2–80 characters)." };
  }

  const address = String(formData.get("address") ?? "").trim() || null;

  // Optional first rating — only when the submitter ticked "I've been here".
  const includeRating = formData.get("rate") === "on";
  let scores = null;
  if (includeRating) {
    const raw = Object.fromEntries(
      CATEGORIES.map((c) => [c, formData.get(c)?.toString()]),
    ) as Record<string, string | undefined>;
    const parsed = parseScores(raw);
    if (!parsed.ok) return { status: "error", message: parsed.error, name };
    scores = parsed.scores;
  }

  const coords = address ? await geocodeAddress(address) : null;

  // Slugs are unique; another shop may already hold the obvious one (including a
  // pending shop this user can't see under RLS). Retry with a numeric suffix on a
  // unique-violation rather than failing the submission.
  const base = slugify(name) || "shop";
  let shopId: string | null = null;
  for (let attempt = 0; attempt < 6 && !shopId; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${attempt + 1}`;
    const { data, error } = await supabase
      .from("shops")
      .insert({
        name,
        slug,
        address,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        status: "pending",
        submitted_by: user.id,
      })
      .select("id")
      .single();

    if (!error && data) {
      shopId = data.id;
      break;
    }
    if (error && error.code !== "23505") {
      return { status: "error", message: error.message, name };
    }
    // 23505 = unique violation on slug; loop tries the next suffix.
  }

  if (!shopId) {
    return { status: "error", message: "Couldn't find a free name slug. Try a more specific name.", name };
  }

  if (scores) {
    const { error } = await supabase.from("ratings").insert({
      shop_id: shopId,
      user_id: user.id,
      ...scores,
      note: parseNote(formData.get("note")?.toString()),
    });
    // The shop is already in; a failed optional rating shouldn't read as total failure.
    if (error) {
      return {
        status: "submitted",
        name,
        message: "Shop submitted, but your rating didn't save — you can add it once it's approved.",
      };
    }
  }

  revalidatePath("/moderate");
  return { status: "submitted", name };
}
