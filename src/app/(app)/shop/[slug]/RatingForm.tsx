"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { saveRating, type RatingState } from "./actions";
import { scoreColor, scorePercent } from "@/lib/palette";
import { CATEGORIES, type Category, type CategoryScores } from "@/lib/types";

const LABEL: Record<Category, string> = {
  ambiance: "Ambiance",
  location: "Location",
  price: "Price",
  coffee: "Coffee",
  food: "Food",
  service: "Service",
};

const BLANK: CategoryScores = {
  ambiance: 2.5,
  location: 2.5,
  price: 2.5,
  coffee: 2.5,
  food: 2.5,
  service: 2.5,
};

function SubmitButton({ editing }: { editing: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-caramel px-4 py-3 text-[13px] font-semibold uppercase tracking-[0.14em]
                 text-espresso transition-colors hover:bg-crema disabled:opacity-55"
    >
      {pending ? "Saving…" : editing ? "Update my rating" : "Save my rating"}
    </button>
  );
}

export function RatingForm({
  shopId,
  slug,
  existing,
  existingNote,
}: {
  shopId: string;
  slug: string;
  existing: CategoryScores | null;
  existingNote: string | null;
}) {
  const [scores, setScores] = useState<CategoryScores>(existing ?? BLANK);
  const [state, formAction] = useActionState<RatingState, FormData>(saveRating, {
    status: "idle",
  });

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="shopId" value={shopId} />
      <input type="hidden" name="slug" value={slug} />

      <ul className="flex flex-col gap-3.5">
        {CATEGORIES.map((category) => {
          const value = scores[category];
          return (
            <li key={category}>
              <div className="mb-1.5 flex items-baseline justify-between">
                <label htmlFor={category} className="text-[12.5px] text-cream">
                  {LABEL[category]}
                </label>
                <span
                  className="tabular text-[13px] font-medium"
                  style={{ color: scoreColor(value) }}
                >
                  {value.toFixed(2).replace(/\.?0+$/, "")}
                </span>
              </div>
              <input
                id={category}
                name={category}
                type="range"
                min={0}
                max={5}
                // Quarter points are the whole convention — the slider can't produce
                // anything else, and the server rejects anything that isn't.
                step={0.25}
                value={value}
                onChange={(e) =>
                  setScores((s) => ({ ...s, [category]: Number(e.target.value) }))
                }
                className="score-slider w-full"
                style={
                  {
                    "--fill": scorePercent(value),
                    "--fill-color": scoreColor(value),
                  } as React.CSSProperties
                }
              />
            </li>
          );
        })}
      </ul>

      <div>
        <label htmlFor="note" className="mb-1.5 block text-[12.5px] text-cream">
          Anything worth remembering?
        </label>
        <textarea
          id="note"
          name="note"
          rows={3}
          defaultValue={existingNote ?? ""}
          placeholder="The croissant situation, the WiFi, the vibes…"
          className="w-full resize-y rounded-lg border border-edge bg-grounds px-3 py-2.5 text-[13.5px]
                     leading-relaxed text-cream placeholder:text-faint focus:border-caramel focus:outline-none"
        />
      </div>

      <SubmitButton editing={existing !== null} />

      {state.status === "error" && (
        <p className="text-[12.5px] text-burnt" role="alert">
          {state.message}
        </p>
      )}
      {state.status === "saved" && (
        <p className="text-[12.5px] text-crema" role="status">
          Saved. The ranking has moved accordingly.
        </p>
      )}
    </form>
  );
}
