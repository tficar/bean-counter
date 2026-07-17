import Link from "next/link";
import { notFound } from "next/navigation";
import { AmenityChips } from "@/components/AmenityChips";
import { CategoryBars, formatScore } from "@/components/CategoryBars";
import { Hours } from "@/components/Hours";
import { RatingForm } from "./RatingForm";
import { getCurrentUser } from "@/lib/auth";
import { getShop } from "@/lib/data";
import { scoreColor } from "@/lib/palette";
import { averageScores, weightedScore } from "@/lib/score";
import { DEFAULT_WEIGHTS } from "@/lib/types";

// No generateStaticParams: every read runs as the signed-in user through RLS, so
// there is nothing to prerender at build time.

export async function generateMetadata(props: PageProps<"/shop/[slug]">) {
  const { slug } = await props.params;
  const shop = await getShop(slug);
  return { title: shop ? `${shop.name} — Bean Counter` : "Not found" };
}

export default async function ShopPage(props: PageProps<"/shop/[slug]">) {
  const { slug } = await props.params;
  const shop = await getShop(slug);
  if (!shop) notFound();

  const user = await getCurrentUser();
  const weights = user?.weights ?? DEFAULT_WEIGHTS;
  const averages = averageScores(shop.ratings.map((r) => r.scores));
  const overall = averages === null ? null : weightedScore(averages, weights);

  const mine = user ? (shop.ratings.find((r) => r.userId === user.id) ?? null) : null;

  return (
    <main className="mx-auto w-full max-w-2xl grow px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      <Link
        href="/"
        className="settle inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-faint transition-colors hover:text-caramel"
      >
        <span aria-hidden>←</span> All shops
      </Link>

      <header className="settle mt-6" style={{ "--i": 1 } as React.CSSProperties}>
        <div className="flex items-start justify-between gap-4">
          <h1 className="font-display text-[2.3rem] leading-[1.02] text-milk sm:text-[2.9rem]">
            {shop.name}
          </h1>
          <span
            className="tabular shrink-0 text-[2rem] font-medium leading-none"
            style={{ color: overall === null ? "var(--faint)" : scoreColor(overall) }}
          >
            {overall === null ? "—" : overall.toFixed(2)}
          </span>
        </div>

        {shop.headline && (
          <p className="font-display mt-2.5 text-[1.05rem] italic leading-snug text-cream/80">
            {shop.headline}
          </p>
        )}

        {shop.address ? (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.address)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2.5 inline-block text-[13px] text-muted underline decoration-edge underline-offset-4 transition-colors hover:text-caramel hover:decoration-caramel"
          >
            {shop.address}
          </a>
        ) : (
          <p className="mt-2.5 text-[12px] italic text-faint">No address yet</p>
        )}
      </header>

      <section className="settle mt-7" style={{ "--i": 2 } as React.CSSProperties}>
        <AmenityChips amenities={shop.amenities} />
      </section>

      {shop.hours && shop.hours.length > 0 && (
        <section className="settle mt-8" style={{ "--i": 3 } as React.CSSProperties}>
          <h2 className="mb-3 text-[10.5px] uppercase tracking-[0.22em] text-faint">Hours</h2>
          <div className="rounded-xl border border-edge/60 bg-grounds/70 p-3 sm:max-w-xs">
            <Hours hours={shop.hours} />
          </div>
        </section>
      )}

      {averages && (
        <section className="settle mt-8" style={{ "--i": 3 } as React.CSSProperties}>
          <h2 className="mb-3.5 text-[10.5px] uppercase tracking-[0.22em] text-faint">
            Average of {shop.ratings.length}
          </h2>
          <div className="rounded-xl border border-edge/60 bg-grounds/70 p-4">
            <CategoryBars scores={averages} showValues />
          </div>
        </section>
      )}

      <section className="settle mt-8" style={{ "--i": 4 } as React.CSSProperties}>
        <h2 className="mb-3.5 text-[10.5px] uppercase tracking-[0.22em] text-faint">
          Who rated it
        </h2>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {shop.ratings.map((rating) => {
            const score = weightedScore(rating.scores, weights);
            return (
              <article
                key={rating.rater}
                className="rounded-xl border border-edge/60 bg-grounds/70 p-4"
              >
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-[1.1rem] text-cream">{rating.rater}</h3>
                  <span
                    className="tabular text-[1.05rem] font-medium leading-none"
                    style={{ color: score === null ? "var(--faint)" : scoreColor(score) }}
                  >
                    {score === null ? "—" : formatScore(score)}
                  </span>
                </div>
                <CategoryBars scores={rating.scores} showValues animate={false} />
                {rating.note && (
                  <p className="mt-3 text-[12.5px] italic leading-relaxed text-muted">
                    {rating.note}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className="settle mt-8" style={{ "--i": 5 } as React.CSSProperties}>
        <h2 className="mb-3.5 text-[10.5px] uppercase tracking-[0.22em] text-faint">
          {mine ? "Your rating" : "Rate it yourself"}
        </h2>
        <div className="rounded-xl border border-edge/60 bg-grounds/70 p-4">
          {user ? (
            <RatingForm
              shopId={shop.id}
              slug={shop.slug}
              existing={mine?.scores ?? null}
              existingNote={mine?.note ?? null}
            />
          ) : (
            <div className="flex flex-col items-start gap-3">
              <p className="text-[13.5px] leading-relaxed text-muted">
                Rating {shop.name} takes an account — one email, no password.
              </p>
              <Link
                href={`/login?next=${encodeURIComponent(`/shop/${shop.slug}`)}`}
                className="rounded-lg bg-caramel px-4 py-2.5 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-espresso transition-colors hover:bg-crema"
              >
                Sign in to rate
              </Link>
            </div>
          )}
        </div>
      </section>

      {shop.notes.length > 0 && (
        <section className="settle mt-8" style={{ "--i": 6 } as React.CSSProperties}>
          <h2 className="mb-3.5 text-[10.5px] uppercase tracking-[0.22em] text-faint">Notes</h2>
          <ul className="flex flex-col gap-2 border-l border-edge pl-4">
            {shop.notes.map((note) => (
              <li key={note} className="text-[13.5px] leading-relaxed text-cream/85">
                {note}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
