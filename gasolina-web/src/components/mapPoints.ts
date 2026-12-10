import { formatPrice, type FuelKey } from "@/lib/fuels";
import type { Station } from "@/lib/stations";
import type { MapPoint } from "./StationMap";

export function toMapPoints(rows: Station[], fuel: FuelKey, max = 400): MapPoint[] {
  return rows.slice(0, max).map((s) => ({
    id: s.id,
    lat: s.lat,
    lon: s.lon,
    price: s.prices[fuel]!,
    label: `<strong>${escape(s.brand)}</strong><br>${escape(s.address)}<br><b>${formatPrice(s.prices[fuel])}</b>`,
  }));
}

function escape(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
