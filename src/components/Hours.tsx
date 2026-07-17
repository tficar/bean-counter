import type { DayHours } from "@/lib/types";

// JS getDay() is Sunday-indexed; our rows are Monday-first.
const MON_FIRST_FROM_JS = [6, 0, 1, 2, 3, 4, 5];

export function Hours({ hours }: { hours: DayHours[] }) {
  const todayIndex = MON_FIRST_FROM_JS[new Date().getDay()];

  return (
    <ul className="flex flex-col gap-1">
      {hours.map((row, i) => {
        const today = i === todayIndex;
        const closed = /closed/i.test(row.hours);
        return (
          <li
            key={row.day}
            className={`flex items-baseline justify-between gap-4 rounded-md px-2 py-1 text-[13px] ${
              today ? "bg-caramel/12" : ""
            }`}
          >
            <span
              className={`w-10 shrink-0 uppercase tracking-[0.08em] ${
                today ? "font-semibold text-crema" : "text-faint"
              }`}
            >
              {row.day}
            </span>
            <span
              className={`tabular text-right ${
                closed ? "text-faint" : today ? "text-cream" : "text-muted"
              }`}
            >
              {row.hours}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
