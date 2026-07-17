import { createClient } from "./supabase/server";
import { DEFAULT_WEIGHTS, type Weights } from "./types";

export type CurrentUser = {
  id: string;
  displayName: string;
  isAdmin: boolean;
  weights: Weights;
};

/**
 * The signed-in user and their saved lens, or null when browsing signed out.
 *
 * Uses getUser() rather than getSession() — getSession trusts the cookie as-is,
 * while getUser revalidates it with Supabase, which is what you want before letting
 * someone write.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, is_admin, weights")
    .eq("id", user.id)
    .maybeSingle();

  return {
    id: user.id,
    displayName: profile?.display_name ?? user.email?.split("@")[0] ?? "You",
    isAdmin: profile?.is_admin ?? false,
    // A profile row is created by trigger, but never assume: fall back to the default
    // lens rather than crashing the page over a missing weights blob.
    weights: (profile?.weights as Weights | undefined) ?? DEFAULT_WEIGHTS,
  };
}
