"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { submitShop, type SubmitState } from "./actions";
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

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-caramel px-4 py-3 text-[13px] font-semibold uppercase tracking-[0.14em] text-espresso transition-colors hover:bg-crema disabled:opacity-55"
    >
      {pending ? "Submitting…" : "Submit for review"}
    </button>
  );
}

export function SubmitForm() {
  const [state, formAction] = useActionState<SubmitState, FormData>(submitShop, { status: "idle" });
  const [rate, setRate] = useState(false);
  const [scores, setScores] = useState<CategoryScores>(BLANK);

  if (state.status === "submitted") {
    return (
      <div className="rounded-xl border border-caramel/40 bg-caramel/10 p-5">
        <p className="font-display text-[1.2rem] text-crema">Thanks — {state.name} is in.</p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
          {state.message ?? "It'll show up on the list and map once it's approved."}
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div>
        <label htmlFor="name" className="mb-1.5 block text-[12.5px] text-cream">
          Shop name
        </label>
        <input
          id="name"
          name="name"
          required
          maxLength={80}
          placeholder="e.g. Black Crow (Grand Central)"
          className="w-full rounded-lg border border-edge bg-grounds px-4 py-3 text-[15px] text-cream placeholder:text-faint focus:border-caramel focus:outline-none"
        />
      </div>

      <div>
        <label htmlFor="address" className="mb-1.5 block text-[12.5px] text-cream">
          Address <span className="text-faint">— optional, but it earns a map pin</span>
        </label>
        <input
          id="address"
          name="address"
          placeholder="123 Central Ave, St. Petersburg, FL"
          className="w-full rounded-lg border border-edge bg-grounds px-4 py-3 text-[15px] text-cream placeholder:text-faint focus:border-caramel focus:outline-none"
        />
      </div>

      <div className="rounded-xl border border-edge/60 bg-grounds/50 p-4">
        <label className="flex cursor-pointer items-center gap-2.5">
          <input
            type="checkbox"
            name="rate"
            checked={rate}
            onChange={(e) => setRate(e.target.checked)}
            className="h-4 w-4 accent-caramel"
          />
          <span className="text-[13px] text-cream">I&rsquo;ve been here — add my rating now</span>
        </label>

        {rate && (
          <ul className="mt-4 flex flex-col gap-3.5">
            {CATEGORIES.map((category) => {
              const value = scores[category];
              return (
                <li key={category}>
                  <div className="mb-1.5 flex items-baseline justify-between">
                    <label htmlFor={category} className="text-[12.5px] text-cream">
                      {LABEL[category]}
                    </label>
                    <span className="tabular text-[13px] font-medium" style={{ color: scoreColor(value) }}>
                      {value.toFixed(2).replace(/\.?0+$/, "")}
                    </span>
                  </div>
                  <input
                    id={category}
                    name={category}
                    type="range"
                    min={0}
                    max={5}
                    step={0.25}
                    value={value}
                    onChange={(e) => setScores((s) => ({ ...s, [category]: Number(e.target.value) }))}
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
            <li>
              <label htmlFor="note" className="mb-1.5 block text-[12.5px] text-cream">
                A note (optional)
              </label>
              <textarea
                id="note"
                name="note"
                rows={2}
                placeholder="The pastry situation, the WiFi, the vibes…"
                className="w-full resize-y rounded-lg border border-edge bg-grounds px-3 py-2.5 text-[13.5px] leading-relaxed text-cream placeholder:text-faint focus:border-caramel focus:outline-none"
              />
            </li>
          </ul>
        )}
      </div>

      <SubmitButton />

      {state.status === "error" && (
        <p className="text-[12.5px] text-burnt" role="alert">
          {state.message}
        </p>
      )}
    </form>
  );
}
