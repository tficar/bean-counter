import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Sits above every page: where to go, who you are, or the way in. */
export async function AccountNav() {
  const user = await getCurrentUser();

  // Pending count for the admin's Review link. RLS lets only an admin see pending
  // shops, so a non-admin query would return 0 anyway — we just skip it.
  let pending = 0;
  if (user?.isAdmin) {
    const supabase = await createClient();
    const { count } = await supabase
      .from("shops")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending");
    pending = count ?? 0;
  }

  return (
    <nav className="mx-auto flex w-full max-w-2xl items-center justify-between px-4 pt-5 sm:px-6">
      <div className="flex items-center gap-4">
        <Link
          href="/"
          className="font-display text-[13px] tracking-tight text-muted transition-colors hover:text-cream"
        >
          Bean Counter
        </Link>
        <Link
          href="/map"
          className="text-[11px] uppercase tracking-[0.14em] text-faint transition-colors hover:text-caramel"
        >
          Map
        </Link>
        <Link
          href="/submit"
          className="text-[11px] uppercase tracking-[0.14em] text-faint transition-colors hover:text-caramel"
        >
          Add
        </Link>
        {user?.isAdmin && (
          <Link
            href="/moderate"
            className="text-[11px] uppercase tracking-[0.14em] text-caramel transition-colors hover:text-crema"
          >
            Review{pending > 0 ? ` (${pending})` : ""}
          </Link>
        )}
      </div>

      {user ? (
        <div className="flex items-center gap-3">
          <span className="text-[11px] uppercase tracking-[0.14em] text-faint">
            {user.displayName}
          </span>
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="text-[11px] uppercase tracking-[0.14em] text-faint transition-colors hover:text-caramel"
            >
              Sign out
            </button>
          </form>
        </div>
      ) : (
        <Link
          href="/login"
          className="rounded-full border border-caramel/40 px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] text-crema transition-colors hover:bg-caramel/15"
        >
          Sign in
        </Link>
      )}
    </nav>
  );
}
