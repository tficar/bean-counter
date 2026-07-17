import Link from "next/link";
import { notFound } from "next/navigation";
import { publishShop } from "./actions";
import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Review — Bean Counter" };

type Pending = {
  id: string;
  name: string;
  address: string | null;
  lat: number | null;
  created_at: string;
  submitter: { display_name: string } | null;
};

export default async function ModeratePage() {
  const user = await getCurrentUser();
  // Non-admins have no business here. The data is RLS-protected regardless, but don't
  // even render the page.
  if (!user?.isAdmin) notFound();

  const supabase = await createClient();
  const { data } = await supabase
    .from("shops")
    .select("id, name, address, lat, created_at, submitter:profiles!shops_submitted_by_fkey(display_name)")
    .eq("status", "pending")
    .order("created_at", { ascending: true });

  const pending = (data ?? []) as unknown as Pending[];

  return (
    <main className="mx-auto w-full max-w-2xl grow px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      <header className="settle mb-7">
        <p className="text-[10.5px] uppercase tracking-[0.34em] text-caramel">Admin</p>
        <h1 className="font-display mt-1.5 text-[2.1rem] leading-none text-milk">Review queue</h1>
      </header>

      {pending.length === 0 ? (
        <p className="settle text-[13.5px] text-muted" style={{ "--i": 1 } as React.CSSProperties}>
          Nothing waiting. New submissions land here.
        </p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {pending.map((shop, i) => (
            <li
              key={shop.id}
              className="settle rounded-xl border border-edge/60 bg-grounds/70 p-4"
              style={{ "--i": i } as React.CSSProperties}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="font-display text-[1.2rem] text-cream">{shop.name}</h2>
                  <p className="mt-1 text-[12.5px] text-muted">
                    {shop.address ?? "No address"}
                    {shop.address && shop.lat === null && (
                      <span className="text-burnt"> · didn&rsquo;t geocode</span>
                    )}
                  </p>
                  <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-faint">
                    from {shop.submitter?.display_name ?? "someone"}
                  </p>
                </div>
                <form action={publishShop}>
                  <input type="hidden" name="shopId" value={shop.id} />
                  <button
                    type="submit"
                    className="shrink-0 rounded-lg bg-caramel px-3.5 py-2 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-espresso transition-colors hover:bg-crema"
                  >
                    Publish
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Link
        href="/"
        className="mt-8 inline-block text-[11px] uppercase tracking-[0.18em] text-faint transition-colors hover:text-caramel"
      >
        ← Back to the list
      </Link>
    </main>
  );
}
