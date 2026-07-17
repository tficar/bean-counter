"use client";

import { useState } from "react";
import { scorePercent } from "@/lib/palette";
import { CATEGORIES, DEFAULT_WEIGHTS, type Category, type Weights } from "@/lib/types";

const LABEL: Record<Category, string> = {
  ambiance: "Ambiance",
  location: "Location",
  price: "Price",
  coffee: "Coffee",
  food: "Food",
  service: "Service",
};

const WEIGHT_MAX = 5;

/** A weight's share of the whole, as a rounded percentage — the honest read of what a
 *  weighting actually does, since only the ratios matter. */
function shares(weights: Weights): Record<Category, number> {
  const total = CATEGORIES.reduce((sum, c) => sum + weights[c], 0);
  const out = {} as Record<Category, number>;
  for (const c of CATEGORIES) out[c] = total === 0 ? 0 : Math.round((weights[c] / total) * 100);
  return out;
}

/** Which categories are pulling hardest, for the collapsed summary line. */
function emphasis(weights: Weights): string {
  const nonDefault = CATEGORIES.some((c) => weights[c] !== 1);
  if (!nonDefault) return "Balanced — every category counts equally";

  const pct = shares(weights);
  const top = [...CATEGORIES].sort((a, b) => pct[b] - pct[a]).filter((c) => pct[c] > 0);
  if (top.length === 0) return "Nothing selected";
  const lead = top.slice(0, 2).map((c) => LABEL[c]);
  return `Leaning ${lead.join(" & ")}`;
}

export function WeightDrawer({
  weights,
  onChange,
  onReset,
  signedIn,
  status,
}: {
  weights: Weights;
  onChange: (next: Weights) => void;
  onReset: () => void;
  signedIn: boolean;
  status: "idle" | "saving" | "saved" | "error";
}) {
  const [open, setOpen] = useState(false);
  const pct = shares(weights);
  const isDefault = CATEGORIES.every((c) => weights[c] === DEFAULT_WEIGHTS[c]);

  return (
    <div className="rounded-xl border border-edge/60 bg-grounds/70">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
      >
        <span>
          <span className="block text-[10.5px] uppercase tracking-[0.2em] text-caramel">
            Your weighting
          </span>
          <span className="mt-0.5 block text-[13px] text-muted">{emphasis(weights)}</span>
        </span>
        <span className="flex items-center gap-2.5">
          {status === "saving" && <span className="text-[10px] uppercase tracking-wide text-faint">Saving…</span>}
          {status === "saved" && <span className="text-[10px] uppercase tracking-wide text-crema">Saved</span>}
          <span className={`text-caramel transition-transform ${open ? "rotate-180" : ""}`} aria-hidden>
            ▾
          </span>
        </span>
      </button>

      {open && (
        <div className="border-t border-edge/60 px-4 pb-4 pt-3.5">
          <ul className="flex flex-col gap-3">
            {CATEGORIES.map((category) => (
              <li key={category}>
                <div className="mb-1 flex items-baseline justify-between">
                  <label htmlFor={`w-${category}`} className="text-[12.5px] text-cream">
                    {LABEL[category]}
                  </label>
                  <span className="tabular text-[11px] text-muted">
                    {weights[category] === 0 ? "off" : `${pct[category]}%`}
                  </span>
                </div>
                <input
                  id={`w-${category}`}
                  type="range"
                  min={0}
                  max={WEIGHT_MAX}
                  step={0.5}
                  value={weights[category]}
                  onChange={(e) => onChange({ ...weights, [category]: Number(e.target.value) })}
                  className="score-slider w-full"
                  style={
                    {
                      "--fill": scorePercent((weights[category] / WEIGHT_MAX) * 5),
                      "--fill-color": "var(--caramel)",
                    } as React.CSSProperties
                  }
                />
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onReset}
              disabled={isDefault}
              className="text-[11px] uppercase tracking-[0.14em] text-faint transition-colors hover:text-caramel disabled:opacity-40"
            >
              Reset to balanced
            </button>
            {!signedIn && (
              <span className="text-[11px] text-faint">Sign in to save this across visits</span>
            )}
            {status === "error" && signedIn && (
              <span className="text-[11px] text-burnt">Couldn&rsquo;t save</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
