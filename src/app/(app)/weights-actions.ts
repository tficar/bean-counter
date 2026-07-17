"use server";

import { parseWeights } from "@/lib/weight-input";
import { createClient } from "@/lib/supabase/server";
import type { Weights } from "@/lib/types";

export type SaveWeightsResult = { ok: boolean; error?: string };

/** Persists the viewer's weighting to their profile. No-op error for signed-out
 *  visitors — their sliders still work, they just don't stick. */
export async function saveWeights(weights: Weights): Promise<SaveWeightsResult> {
  const parsed = parseWeights(weights as Record<string, unknown>);
  if (!parsed.ok) return { ok: false, error: parsed.error };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "not signed in" };

  const { error } = await supabase
    .from("profiles")
    .update({ weights: parsed.weights })
    .eq("id", user.id);

  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
