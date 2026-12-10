import { NextResponse } from "next/server";
import { DEFAULT_FUEL, fuelBySlug } from "@/lib/fuels";
import { getDataset, nearby } from "@/lib/stations";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const lat = Number(url.searchParams.get("lat"));
  const lon = Number(url.searchParams.get("lon"));
  const radius = Math.min(50, Math.max(1, Number(url.searchParams.get("radio")) || 10));
  const fuel = fuelBySlug(url.searchParams.get("c") || "") ?? DEFAULT_FUEL;
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return NextResponse.json({ error: "Coordenadas no válidas" }, { status: 400 });
  }
  try {
    const d = await getDataset();
    const stations = nearby(d, lat, lon, radius, fuel.key).slice(0, 60);
    return NextResponse.json(
      { updatedAt: d.updatedAt, sample: d.sample, fuel: fuel.slug, radius, stations },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
    );
  } catch {
    return NextResponse.json({ error: "No se pudieron obtener los precios ahora mismo" }, { status: 503 });
  }
}
