import "server-only";
import { FUELS, type FuelKey } from "./fuels";
import { distanceKm } from "./geo";
import { placeSlug, prettyBrand, prettyPlace } from "./text";
import { buildSampleResponse } from "./sample";

/**
 * El Ministerio ha movido la API a energia.serviciosmin.gob.es (mismas rutas y JSON).
 * Probamos primero el dominio nuevo y luego el antiguo. FUEL_API_URL (si existe) va delante.
 */
const API_PATH = "/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/";
const API_URLS = [
  process.env.FUEL_API_URL,
  `https://energia.serviciosmin.gob.es${API_PATH}`,
  `https://sedeaplicaciones.minetur.gob.es${API_PATH}`,
].filter((u): u is string => !!u);

/** El Ministerio actualiza cada ~30 min; no tiene sentido pedirlo más a menudo. */
const TTL_MS = 30 * 60 * 1000;

export type Prices = Partial<Record<FuelKey, number>>;

export interface Station {
  id: string;
  brand: string;
  address: string;
  postalCode: string;
  locality: string;
  municipality: string;
  municipalitySlug: string;
  province: string;
  provinceSlug: string;
  lat: number;
  lon: number;
  schedule: string;
  prices: Prices;
}

export interface Place {
  slug: string;
  name: string;
  count: number;
}

export interface Dataset {
  /** Fecha/hora de los precios según el Ministerio, p. ej. "10/12/2026 9:21:34" */
  updatedAt: string;
  fetchedAt: number;
  sample: boolean;
  stations: Station[];
  provinces: Place[];
  municipalitiesByProvince: Map<string, Place[]>;
}

type RawStation = Record<string, string>;
interface RawResponse {
  Fecha: string;
  ListaEESSPrecio: RawStation[];
  ResultadoConsulta?: string;
}

/** "1,459" -> 1.459 (precios: solo positivos) */
function num(v: string | undefined): number | undefined {
  const n = coord(v);
  return n != null && n > 0 ? n : undefined;
}

/** "-3,703790" -> -3.70379 (coordenadas: pueden ser negativas) */
function coord(v: string | undefined): number | undefined {
  if (!v || !v.trim()) return undefined;
  const n = Number(v.trim().replace(",", "."));
  return Number.isFinite(n) ? n : undefined;
}

function normalize(raw: RawResponse, sample: boolean): Dataset {
  const stations: Station[] = [];
  for (const r of raw.ListaEESSPrecio) {
    const lat = coord(r["Latitud"]);
    const lon = coord(r["Longitud (WGS84)"]);
    if (lat == null || lon == null) continue;
    const prices: Prices = {};
    for (const f of FUELS) {
      const p = num(r[f.apiField]);
      if (p != null) prices[f.key] = p;
    }
    if (Object.keys(prices).length === 0) continue;
    const province = prettyPlace(r["Provincia"] || "");
    const municipality = prettyPlace(r["Municipio"] || "");
    stations.push({
      id: r["IDEESS"],
      brand: prettyBrand(r["Rótulo"] || ""),
      address: prettyPlace(r["Dirección"] || ""),
      postalCode: r["C.P."] || "",
      locality: prettyPlace(r["Localidad"] || ""),
      municipality,
      municipalitySlug: placeSlug(municipality),
      province,
      provinceSlug: placeSlug(province),
      lat,
      lon,
      schedule: r["Horario"] || "",
      prices,
    });
  }

  const provMap = new Map<string, Place>();
  const muniMap = new Map<string, Map<string, Place>>();
  for (const s of stations) {
    const p = provMap.get(s.provinceSlug) ?? { slug: s.provinceSlug, name: s.province, count: 0 };
    p.count++;
    provMap.set(s.provinceSlug, p);
    let m = muniMap.get(s.provinceSlug);
    if (!m) muniMap.set(s.provinceSlug, (m = new Map()));
    const mu = m.get(s.municipalitySlug) ?? { slug: s.municipalitySlug, name: s.municipality, count: 0 };
    mu.count++;
    m.set(s.municipalitySlug, mu);
  }
  const byName = (a: Place, b: Place) => a.name.localeCompare(b.name, "es");
  const municipalitiesByProvince = new Map<string, Place[]>();
  for (const [k, v] of muniMap) municipalitiesByProvince.set(k, [...v.values()].sort(byName));

  return {
    updatedAt: raw.Fecha,
    fetchedAt: Date.now(),
    sample,
    stations,
    provinces: [...provMap.values()].sort(byName),
    municipalitiesByProvince,
  };
}

async function downloadFrom(url: string): Promise<RawResponse> {
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 (comparador-carburantes)" },
    // No usar cache: "no-store": convertiría las páginas ISR en dinámicas y rompería el render.
    // El JSON (~10 MB) supera el límite de caché de Next (2 MB), así que realmente
    // se cachea en memoria con `current` (ver getDataset).
    next: { revalidate: 1800 },
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`${url} respondió ${res.status}`);
  const json = (await res.json()) as RawResponse;
  if (!Array.isArray(json.ListaEESSPrecio) || json.ListaEESSPrecio.length === 0) {
    throw new Error(`${url} devolvió una lista vacía`);
  }
  return json;
}

async function download(): Promise<RawResponse> {
  const errors: string[] = [];
  for (const url of API_URLS) {
    try {
      return await downloadFrom(url);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }
  throw new Error("Ninguna URL de la API respondió: " + errors.join(" | "));
}

let current: Dataset | null = null;
let inflight: Promise<Dataset> | null = null;

const isBuild = process.env.NEXT_PHASE === "phase-production-build";

function emptyDataset(): Dataset {
  return {
    updatedAt: "",
    fetchedAt: 0,
    sample: false,
    stations: [],
    provinces: [],
    municipalitiesByProvince: new Map(),
  };
}

/**
 * Devuelve el dataset en memoria, refrescándolo si tiene más de 30 minutos.
 * Si la API falla y tenemos datos anteriores, se sirven los anteriores.
 */
export async function getDataset(): Promise<Dataset> {
  if (process.env.FUEL_USE_SAMPLE === "1") {
    return (current ??= normalize(buildSampleResponse(), true));
  }
  if (current && Date.now() - current.fetchedAt < TTL_MS) return current;
  inflight ??= download()
    .then((raw) => (current = normalize(raw, false)))
    .finally(() => {
      inflight = null;
    });
  try {
    return await inflight;
  } catch (err) {
    console.error("[stations] error descargando precios:", err);
    if (current) return current;
    // En el build no rompemos: las páginas se regeneran en cuanto haya datos.
    if (isBuild) return emptyDataset();
    throw err;
  }
}

/* ----------------------------- Consultas ----------------------------- */

export function withFuel(stations: Station[], fuel: FuelKey): Station[] {
  return stations
    .filter((s) => s.prices[fuel] != null)
    .sort((a, b) => a.prices[fuel]! - b.prices[fuel]!);
}

export interface Stats {
  count: number;
  min: number | null;
  max: number | null;
  avg: number | null;
}

export function stats(stations: Station[], fuel: FuelKey): Stats {
  let min = Infinity,
    max = -Infinity,
    sum = 0,
    count = 0;
  for (const s of stations) {
    const p = s.prices[fuel];
    if (p == null) continue;
    count++;
    sum += p;
    if (p < min) min = p;
    if (p > max) max = p;
  }
  if (!count) return { count: 0, min: null, max: null, avg: null };
  return { count, min, max, avg: sum / count };
}

export function inProvince(d: Dataset, provinceSlug: string): Station[] {
  return d.stations.filter((s) => s.provinceSlug === provinceSlug);
}

export function inMunicipality(d: Dataset, provinceSlug: string, municipalitySlug: string): Station[] {
  return d.stations.filter((s) => s.provinceSlug === provinceSlug && s.municipalitySlug === municipalitySlug);
}

export interface NearbyStation extends Station {
  distanceKm: number;
}

export function nearby(d: Dataset, lat: number, lon: number, radiusKm: number, fuel: FuelKey): NearbyStation[] {
  const out: NearbyStation[] = [];
  // Filtro rápido por caja antes de calcular distancias exactas
  const dLat = radiusKm / 111;
  const dLon = radiusKm / (111 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  for (const s of d.stations) {
    if (s.prices[fuel] == null) continue;
    if (Math.abs(s.lat - lat) > dLat || Math.abs(s.lon - lon) > dLon) continue;
    const dist = distanceKm(lat, lon, s.lat, s.lon);
    if (dist <= radiusKm) out.push({ ...s, distanceKm: dist });
  }
  return out.sort((a, b) => a.prices[fuel]! - b.prices[fuel]!);
}

/** Media por provincia para el ranking nacional */
export function provinceRanking(d: Dataset, fuel: FuelKey): (Place & Stats)[] {
  const groups = new Map<string, Station[]>();
  for (const s of d.stations) {
    const g = groups.get(s.provinceSlug);
    if (g) g.push(s);
    else groups.set(s.provinceSlug, [s]);
  }
  return d.provinces
    .map((p) => ({ ...p, ...stats(groups.get(p.slug) ?? [], fuel) }))
    .filter((p) => p.avg != null)
    .sort((a, b) => a.avg! - b.avg!);
}
