import { RankedList, type RankedShop } from "@/components/RankedList";
import { getCurrentUser } from "@/lib/auth";
import { getShops } from "@/lib/data";
import { averageScores } from "@/lib/score";
import { DEFAULT_WEIGHTS } from "@/lib/types";

export default async function Home() {
  const [shops, user] = await Promise.all([getShops(), getCurrentUser()]);

  // Averages don't depend on weights, so compute them once on the server; the client
  // list combines them with the live weighting to rank. Shops with no ratings can't be
  // scored, so they're dropped from the ranking rather than shown as "—".
  const ranked: RankedShop[] = shops
    .map((shop) => ({
      slug: shop.slug,
      name: shop.name,
      headline: shop.headline,
      raterCount: shop.ratings.length,
      averages: averageScores(shop.ratings.map((r) => r.scores)),
    }))
    .filter((s): s is RankedShop => s.averages !== null);

  return (
    <main className="mx-auto w-full max-w-2xl grow px-4 pb-20 pt-10 sm:px-6 sm:pt-16">
      <header className="settle mb-8">
        <p className="text-[10.5px] uppercase tracking-[0.34em] text-caramel">St. Petersburg</p>
        <h1 className="font-display mt-2.5 text-[2.9rem] leading-[0.92] text-milk sm:text-[3.6rem]">
          Bean
          <br />
          <span className="text-caramel">Counter</span>
        </h1>
        <p className="font-display mt-3.5 text-[1.05rem] italic text-cream/80">
          Coffee shops, rated six ways.
        </p>
        <p className="mt-2.5 max-w-md text-[13px] leading-relaxed text-muted">
          Ambiance, location, price, coffee, food, service — weighted however you like.
        </p>
      </header>

      <RankedList
        shops={ranked}
        initialWeights={user?.weights ?? DEFAULT_WEIGHTS}
        signedIn={user !== null}
      />
    </main>
  );
}
