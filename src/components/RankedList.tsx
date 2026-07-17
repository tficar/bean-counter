"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ShopCard } from "./ShopCard";
import { WeightDrawer } from "./WeightDrawer";
import { saveWeights } from "@/app/(app)/weights-actions";
import { weightedScore } from "@/lib/score";
import { DEFAULT_WEIGHTS, type CategoryScores, type Weights } from "@/lib/types";

export type RankedShop = {
  slug: string;
  name: string;
  headline: string | null;
  raterCount: number;
  averages: CategoryScores;
};

type SaveStatus = "idle" | "saving" | "saved" | "error";

/**
 * The ranked list, re-sorting live as the weighting changes.
 *
 * Scores are computed here in the browser from each shop's category averages (which
 * don't depend on weights) and the current weights, so dragging a slider re-ranks
 * instantly with no round-trip. Saving is a separate, debounced concern: state updates
 * are immediate, the write to the profile trails 600ms behind the last drag.
 */
export function RankedList({
  shops,
  initialWeights,
  signedIn,
}: {
  shops: RankedShop[];
  initialWeights: Weights;
  signedIn: boolean;
}) {
  const [weights, setWeights] = useState<Weights>(initialWeights);
  const [status, setStatus] = useState<SaveStatus>("idle");

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const ranked = useMemo(() => {
    return [...shops]
      .map((shop) => ({ shop, score: weightedScore(shop.averages, weights) }))
      .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  }, [shops, weights]);

  // Clear pending timers on unmount.
  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (clearTimer.current) clearTimeout(clearTimer.current);
    };
  }, []);

  // Persisting is a side effect of the edit itself, debounced 600ms behind the last
  // drag — done here in the handler, not an effect watching weights, so the ranking
  // updates instantly and the write trails.
  function update(next: Weights) {
    setWeights(next);
    if (!signedIn) return; // sliders still work, they just don't stick

    if (saveTimer.current) clearTimeout(saveTimer.current);
    setStatus("saving");
    saveTimer.current = setTimeout(() => {
      saveWeights(next).then((result) => {
        setStatus(result.ok ? "saved" : "error");
        if (result.ok) {
          if (clearTimer.current) clearTimeout(clearTimer.current);
          clearTimer.current = setTimeout(() => setStatus("idle"), 1600);
        }
      });
    }, 600);
  }

  return (
    <div className="flex flex-col gap-4">
      <WeightDrawer
        weights={weights}
        onChange={update}
        onReset={() => update({ ...DEFAULT_WEIGHTS })}
        signedIn={signedIn}
        status={status}
      />

      <ol className="flex flex-col gap-2.5">
        {ranked.map(({ shop, score }, i) => (
          <ShopCard
            key={shop.slug}
            index={i + 1}
            rank={i + 1}
            name={shop.name}
            slug={shop.slug}
            score={score}
            averages={shop.averages}
            headline={shop.headline}
            raterCount={shop.raterCount}
          />
        ))}
      </ol>
    </div>
  );
}
