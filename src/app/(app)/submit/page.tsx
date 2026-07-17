import Link from "next/link";
import { SubmitForm } from "./SubmitForm";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Add a shop — Bean Counter" };

export default async function SubmitPage() {
  // The proxy already keeps signed-out visitors out of /submit, but check anyway so
  // the page never renders a form that can't submit.
  const user = await getCurrentUser();

  return (
    <main className="mx-auto w-full max-w-lg grow px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      <Link
        href="/"
        className="settle inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-faint transition-colors hover:text-caramel"
      >
        <span aria-hidden>←</span> All shops
      </Link>

      <header className="settle mt-6 mb-7" style={{ "--i": 1 } as React.CSSProperties}>
        <h1 className="font-display text-[2.3rem] leading-none text-milk">Add a shop</h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-muted">
          Know a St. Pete spot that isn&rsquo;t here? Add it. New shops are reviewed before
          they join the list, so it won&rsquo;t appear right away.
        </p>
      </header>

      <div className="settle" style={{ "--i": 2 } as React.CSSProperties}>
        {user ? (
          <SubmitForm />
        ) : (
          <div className="rounded-xl border border-edge/60 bg-grounds/70 p-5">
            <p className="text-[13.5px] text-muted">
              Adding a shop takes an account.{" "}
              <Link href="/login?next=/submit" className="text-caramel underline underline-offset-4">
                Sign in
              </Link>{" "}
              to continue.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
