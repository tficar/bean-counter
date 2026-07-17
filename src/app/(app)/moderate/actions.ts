"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/**
 * Publishes a pending shop. The admin-only RLS policy (shops_update_admin) is the real
 * gate — this action can't elevate anyone; a non-admin's update simply matches no rows.
 */
export async function publishShop(formData: FormData): Promise<void> {
  const shopId = String(formData.get("shopId") ?? "");
  if (!shopId) return;

  const supabase = await createClient();
  await supabase.from("shops").update({ status: "published" }).eq("id", shopId);

  revalidatePath("/moderate");
  revalidatePath("/");
  revalidatePath("/map");
}
