"use client";

import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";
import { scoreColorHex } from "@/lib/palette";

export type MapPin = {
  slug: string;
  name: string;
  score: number | null;
  lat: number;
  lng: number;
};

/**
 * Leaflet map of the pinned shops, each dot coloured by the viewer's weighted score.
 *
 * Leaflet is imported inside the effect, never at module scope, so it never touches
 * `window` during server rendering. CARTO's dark tiles are used instead of the light
 * OSM default so the map belongs to the espresso theme rather than fighting it.
 */
export function MapView({ pins }: { pins: MapPin[] }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || pins.length === 0) return;

    let map: import("leaflet").Map | null = null;
    let cancelled = false;

    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      map = L.map(containerRef.current, { scrollWheelZoom: false, attributionControl: true });

      L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        maxZoom: 20,
      }).addTo(map);

      const bounds = L.latLngBounds([]);
      for (const pin of pins) {
        const color = pin.score === null ? "#6e5d4f" : scoreColorHex(pin.score);
        const marker = L.circleMarker([pin.lat, pin.lng], {
          radius: 9,
          color: "#f3e9dd",
          weight: 2,
          fillColor: color,
          fillOpacity: 0.95,
        }).addTo(map!);

        const score = pin.score === null ? "—" : pin.score.toFixed(2);
        marker.bindPopup(
          `<a class="map-popup" href="/shop/${pin.slug}">
             <span class="map-popup-name">${escapeHtml(pin.name)}</span>
             <span class="map-popup-score" style="color:${color}">${score}</span>
           </a>`,
          { closeButton: false },
        );
        marker.on("mouseover", () => marker.openPopup());
        bounds.extend([pin.lat, pin.lng]);
      }

      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    })();

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [pins]);

  return (
    <div
      ref={containerRef}
      className="h-[62vh] min-h-80 w-full overflow-hidden rounded-xl border border-edge/60 bg-grounds"
      role="application"
      aria-label="Map of coffee shops"
    />
  );
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
