import { centroid, distance, inPolygon, LatLng } from '../lib/geo';
import type { ZoneKind } from '../lib/tariff';

export interface Zone {
  id: string;
  kind: ZoneKind;
  street: string;
  polygon: LatLng[];
}

/**
 * DATOS DE EJEMPLO: rectángulos aproximados sobre el centro de Zaragoza.
 * Sustituir por los polígonos oficiales (datos abiertos del Ayuntamiento / planos de Z+M).
 */
const rect = (s: number, w: number, n: number, e: number): LatLng[] => [
  { latitude: s, longitude: w }, { latitude: n, longitude: w },
  { latitude: n, longitude: e }, { latitude: s, longitude: e },
];

export const ZONES: Zone[] = [
  { id: 'coso', kind: 'blue', street: 'Calle Coso', polygon: rect(41.6500, -0.8840, 41.6540, -0.8760) },
  { id: 'espana', kind: 'blue', street: 'Plaza de España', polygon: rect(41.6440, -0.8920, 41.6500, -0.8840) },
  { id: 'pamplona', kind: 'blue', street: 'Paseo Pamplona', polygon: rect(41.6400, -0.8950, 41.6440, -0.8850) },
  { id: 'sanmiguel', kind: 'orange', street: 'Calle San Miguel', polygon: rect(41.6460, -0.8840, 41.6500, -0.8760) },
  { id: 'delicias', kind: 'orange', street: 'Calle Delicias', polygon: rect(41.6460, -0.9050, 41.6520, -0.8950) },
  { id: 'universidad', kind: 'orange', street: 'Plaza San Francisco', polygon: rect(41.6410, -0.9050, 41.6460, -0.8950) },
];

export const ZARAGOZA: LatLng = { latitude: 41.6488, longitude: -0.8891 };

export const zoneById = (id: string) => ZONES.find((z) => z.id === id);

/** Zona en la que está el punto, o la más cercana a menos de 150 m (error del GPS). */
export function detectZone(p: LatLng): Zone | undefined {
  const inside = ZONES.find((z) => inPolygon(p, z.polygon));
  if (inside) return inside;
  const near = ZONES.map((z) => ({ z, d: distance(p, centroid(z.polygon)) })).sort((a, b) => a.d - b.d)[0];
  return near && near.d < 150 ? near.z : undefined;
}
