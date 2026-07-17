import type { Amenities } from "@/lib/types";

const WATER_LABEL: Record<string, string> = {
  station: "Water station",
  behind_counter: "Water behind counter",
  fountain: "Water fountain",
  none: "No water",
};

/**
 * Only renders what the notes actually established. A missing chip means "never
 * recorded" — the UI stays quiet rather than implying a "no" nobody wrote down.
 */
export function AmenityChips({ amenities }: { amenities: Amenities }) {
  const chips: { label: string; good?: boolean }[] = [];

  if (amenities.hasWifi === false) {
    chips.push({ label: "No WiFi", good: false });
  } else if (amenities.hasWifi === true) {
    chips.push({
      label:
        amenities.wifiDown !== null
          ? `WiFi ${formatSpeed(amenities.wifiDown)}/${formatSpeed(amenities.wifiUp)}`
          : "WiFi",
      good: true,
    });
  }

  if (amenities.outdoorSeating !== null) {
    chips.push({
      label: amenities.outdoorSeating ? "Outdoor seating" : "No outdoor seating",
      good: amenities.outdoorSeating,
    });
  }

  if (amenities.waterAccess) {
    chips.push({
      label: WATER_LABEL[amenities.waterAccess],
      good: amenities.waterAccess === "station" || amenities.waterAccess === "fountain",
    });
  }

  if (amenities.foodSelection) chips.push({ label: amenities.foodSelection });

  if (chips.length === 0) return null;

  return (
    <ul className="flex flex-wrap gap-1.5">
      {chips.map((chip) => (
        <li
          key={chip.label}
          className={`rounded-full border px-2.5 py-1 text-[11px] leading-none ${
            chip.good === false
              ? "border-burnt/50 bg-burnt/10 text-burnt"
              : chip.good
                ? "border-caramel/35 bg-caramel/10 text-crema"
                : "border-edge bg-raised/60 text-muted"
          }`}
        >
          {chip.label}
        </li>
      ))}
    </ul>
  );
}

function formatSpeed(value: number | null): string {
  return value === null ? "?" : String(value);
}
