"use client";
import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

export interface MapPoint {
  id: string;
  lat: number;
  lon: number;
  price: number;
  label: string;
}

/** Mapa OpenStreetMap con un círculo por gasolinera, verde (barata) → rojo (cara). */
export default function StationMap({ points, center }: { points: MapPoint[]; center?: [number, number] }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!el.current || !points.length) return;
    let map: import("leaflet").Map | undefined;
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled || !el.current) return;
      map = L.map(el.current, { scrollWheelZoom: false });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      const prices = points.map((p) => p.price);
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      const color = (p: number) => {
        const t = max - min < 0.005 ? 0 : (p - min) / (max - min);
        return `hsl(${Math.round(140 - 140 * t)}, 70%, 38%)`;
      };
      const group = L.featureGroup();
      // Las más caras primero para que las baratas queden encima
      for (const p of [...points].sort((a, b) => b.price - a.price)) {
        L.circleMarker([p.lat, p.lon], {
          radius: 8,
          color: "#fff",
          weight: 2,
          fillColor: color(p.price),
          fillOpacity: 0.95,
        })
          .bindPopup(p.label)
          .addTo(group);
      }
      group.addTo(map);
      if (center) {
        map.setView(center, 13);
        L.circleMarker(center, { radius: 6, color: "#1d4ed8", fillColor: "#3b82f6", fillOpacity: 1 })
          .bindPopup("Tu ubicación")
          .addTo(map);
      } else {
        map.fitBounds(group.getBounds().pad(0.05));
      }
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [points, center]);

  if (!points.length) return null;
  return <div ref={el} className="map" />;
}
