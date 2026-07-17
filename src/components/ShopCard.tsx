import Link from "next/link";
import { CategoryBars, formatScore } from "./CategoryBars";
import { scoreColor } from "@/lib/palette";
import type { CategoryScores } from "@/lib/types";

export function ShopCard({
  rank,
  name,
  slug,
  score,
  averages,
  headline,
  raterCount,
  index,
}: {
  rank: number;
  name: string;
  slug: string;
  score: number | null;
  averages: CategoryScores;
  headline: string | null;
  raterCount: number;
  index: number;
}) {
  return (
    <li className="settle" style={{ "--i": index } as React.CSSProperties}>
      <Link
        href={`/shop/${slug}`}
        className="group block rounded-xl border border-edge/60 bg-grounds/70 p-4
                   transition-colors duration-300 hover:border-caramel/50 hover:bg-raised/70"
      >
        <div className="flex items-start gap-3.5">
          <span className="tabular mt-1 w-5 shrink-0 text-[11px] text-faint">
            {String(rank).padStart(2, "0")}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display truncate text-[1.28rem] leading-tight text-cream transition-colors group-hover:text-milk">
                {name}
              </h2>
              <span
                className="tabular shrink-0 text-[1.28rem] font-medium leading-none"
                style={{ color: score === null ? "var(--faint)" : scoreColor(score) }}
              >
                {score === null ? "—" : score.toFixed(2)}
              </span>
            </div>

            <p className="mt-1 text-[10.5px] uppercase tracking-[0.13em] text-faint">
              {raterCount} {raterCount === 1 ? "rating" : "ratings"}
            </p>

            <div className="mt-3">
              <CategoryBars scores={averages} />
            </div>

            {headline && (
              <p className="mt-3 line-clamp-2 text-[12.5px] leading-snug italic text-muted">
                {headline}
              </p>
            )}
          </div>
        </div>
      </Link>
    </li>
  );
}

export { formatScore };
