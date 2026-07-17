"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { status: "idle" | "sent" | "error"; message?: string };

export async function sendMagicLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { status: "error", message: "Enter your email." };

  const supabase = await createClient();
  const next = String(formData.get("next") ?? "/");

  // Origin comes from the request so this works on localhost and on Vercel without
  // a hardcoded URL. Supabase still only honours origins on its redirect allowlist.
  const host = (await headers()).get("host");
  const protocol = host?.startsWith("localhost") ? "http" : "https";
  const origin = `${protocol}://${host}`;

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}`,
      // Only Tristan and Kristin are pre-created; friends signing in for the first
      // time get an account made for them by the handle_new_user trigger.
      shouldCreateUser: true,
    },
  });

  if (error) return { status: "error", message: error.message };
  return { status: "sent" };
}
