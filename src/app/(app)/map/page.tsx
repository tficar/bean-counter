import Link from "next/link";
import { MapView, type MapPin } from "@/components/MapView";
import { getCurrentUser } from "@/lib/auth";
import { getShops } from "@/lib/data";
import { scoreColor } from "@/lib/palette";
import { averageScores, weightedScore } from "@/lib/score";
import { DEFAULT_WEIGHTS } from "@/lib/types";

export const metadata = { title: "Map — Bean Counter" };

export default async function MapPage() {
  const [shops, user] = await Promise.all([getShops(), getCurrentUser()]);
  const weights = user?.weights ?? DEFAULT_WEIGHTS;

  const scored = shops.map((shop) => {
    const averages = averageScores(shop.ratings.map((r) => r.scores));
    return { shop, score: averages === null ? null : weightedScore(averages, weights) };
  });

  const pins: MapPin[] = scored
    .filter((s): s is typeof s & { shop: { lat: number; lng: number } } =>
      s.shop.lat !== null && s.shop.lng !== null,
    )
    .map(({ shop, score }) => ({
      slug: shop.slug,
      name: shop.name,
      score,
      lat: shop.lat!,
      lng: shop.lng!,
    }));

  // Shops we couldn't place — surfaced, not hidden, so a missing pin is visible.
  const unplaced = scored.filter(({ shop }) => shop.lat === null || shop.lng === null);

  return (
    <main className="mx-auto w-full max-w-2xl grow px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      <header className="settle mb-5 flex items-baseline justify-between gap-4">
        <div>
          <p className="text-[10.5px] uppercase tracking-[0.34em] text-caramel">St. Petersburg</p>
          <h1 className="font-display mt-1.5 text-[2.1rem] leading-none text-milk">The map</h1>
        </div>
        <Link
          href="/"
          className="text-[11px] uppercase tracking-[0.18em] text-faint transition-colors hover:text-caramel"
        >
          List →
        </Link>
      </header>

      <div className="settle" style={{ "--i": 1 } as React.CSSProperties}>
        <MapView pins={pins} />
        <p className="mt-2.5 text-[11.5px] leading-relaxed text-faint">
          Each dot is coloured by its score{user ? ", weighted your way" : ""} — burnt brown
          low, warm crema high. Tap a dot for the shop.
        </p>
      </div>

      {unplaced.length > 0 && (
        <section className="settle mt-8" style={{ "--i": 2 } as React.CSSProperties}>
          <h2 className="mb-3 text-[10.5px] uppercase tracking-[0.22em] text-faint">
            No location yet
          </h2>
          <ul className="flex flex-col gap-1.5">
            {unplaced.map(({ shop, score }) => (
              <li key={shop.slug}>
                <Link
                  href={`/shop/${shop.slug}`}
                  className="flex items-baseline justify-between gap-3 rounded-lg border border-edge/60 bg-grounds/70 px-4 py-3 transition-colors hover:border-caramel/50"
                >
                  <span className="font-display text-[1.05rem] text-cream">{shop.name}</span>
                  <span
                    className="tabular text-[13px] font-medium"
                    style={{ color: score === null ? "var(--faint)" : scoreColor(score) }}
                  >
                    {score === null ? "—" : score.toFixed(2)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
