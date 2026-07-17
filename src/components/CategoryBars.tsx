import { CATEGORIES, type CategoryScores } from "@/lib/types";
import { scoreColor, scorePercent } from "@/lib/palette";

// Three letters, fixed width, always the same order. The point is that a shop's
// silhouette becomes recognizable — you learn to spot a short COF bar at a glance.
const SHORT: Record<string, string> = {
  ambiance: "AMB",
  location: "LOC",
  price: "PRI",
  coffee: "COF",
  food: "FOO",
  service: "SER",
};

export function CategoryBars({
  scores,
  showValues = false,
  animate = true,
}: {
  scores: CategoryScores;
  showValues?: boolean;
  animate?: boolean;
}) {
  return (
    <ul className="flex flex-col gap-[5px]">
      {CATEGORIES.map((category, i) => {
        const value = scores[category];
        return (
          <li key={category} className="flex items-center gap-2.5">
            <span className="tabular w-[26px] shrink-0 text-[9px] font-medium tracking-[0.09em] text-faint">
              {SHORT[category]}
            </span>

            <span className="relative h-[5px] flex-1 overflow-hidden rounded-full bg-edge/45">
              <span
                className={`absolute inset-y-0 left-0 rounded-full ${animate ? "pour" : ""}`}
                style={
                  {
                    width: scorePercent(value),
                    background: scoreColor(value),
                    "--i": i,
                  } as React.CSSProperties
                }
              />
            </span>

            {showValues && (
              <span className="tabular w-[30px] shrink-0 text-right text-[10px] text-muted">
                {formatScore(value)}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** 3.75 stays 3.75; 4 stays 4. Trailing zeros would make the column look computed. */
export function formatScore(value: number): string {
  return Number(value.toFixed(2)).toString();
}
