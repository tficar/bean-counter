/**
 * One warm ramp, burnt brown at 0 to crema at 5, used everywhere a score is drawn —
 * category bars now, map pins later. Keeping it here means the list and the map can
 * never drift into telling different colour stories about the same number.
 */
export function scoreColor(score: number): string {
  const t = Math.max(0, Math.min(1, score / 5));
  // oklab keeps the midpoints from going muddy the way sRGB mixing does.
  return `color-mix(in oklab, var(--crema) ${(t * 100).toFixed(1)}%, var(--burnt))`;
}

/** Bar/pin length as a percentage of the 0-5 scale. */
export function scorePercent(score: number): string {
  return `${((Math.max(0, Math.min(5, score)) / 5) * 100).toFixed(2)}%`;
}

// burnt (#8a4b2a) and crema (#e9b878) — the same two ends as the CSS ramp above.
const BURNT: [number, number, number] = [138, 75, 42];
const CREMA: [number, number, number] = [233, 184, 120];

/**
 * The warm ramp as a concrete hex string, for places that can't resolve CSS vars —
 * Leaflet map markers draw the fill as an SVG attribute. Kept next to scoreColor so
 * the map and the list never tell different colour stories about the same number.
 */
export function scoreColorHex(score: number): string {
  const t = Math.max(0, Math.min(1, score / 5));
  const channel = (i: number) => Math.round(BURNT[i] + (CREMA[i] - BURNT[i]) * t);
  return `#${[0, 1, 2].map((i) => channel(i).toString(16).padStart(2, "0")).join("")}`;
}
