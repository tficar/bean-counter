"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { sendMagicLink, type LoginState } from "./actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-caramel px-4 py-3 text-[13px] font-semibold uppercase tracking-[0.14em] text-espresso
                 transition-colors hover:bg-crema disabled:opacity-55"
    >
      {pending ? "Sending…" : "Email me a link"}
    </button>
  );
}

export function LoginForm({ next }: { next: string }) {
  const [state, formAction] = useActionState<LoginState, FormData>(sendMagicLink, {
    status: "idle",
  });

  if (state.status === "sent") {
    return (
      <div className="rounded-xl border border-caramel/40 bg-caramel/10 p-5">
        <p className="font-display text-[1.15rem] text-crema">Check your email.</p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
          We sent you a link. Open it on this device and you&rsquo;re in — no password.
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <label htmlFor="email" className="sr-only">
        Email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="you@example.com"
        className="w-full rounded-lg border border-edge bg-grounds px-4 py-3 text-[15px] text-cream
                   placeholder:text-faint focus:border-caramel focus:outline-none"
      />
      <SubmitButton />
      {state.status === "error" && (
        <p className="text-[12.5px] text-burnt" role="alert">
          {state.message}
        </p>
      )}
    </form>
  );
}
