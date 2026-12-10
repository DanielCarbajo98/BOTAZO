import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AdSlot from "@/components/AdSlot";
import FuelTabs from "@/components/FuelTabs";
import StationMap from "@/components/StationMap";
import StationTable from "@/components/StationTable";
import StatsRow from "@/components/StatsRow";
import UpdatedBadge from "@/components/UpdatedBadge";
import { toMapPoints } from "@/components/mapPoints";
import { fuelBySlug, formatPrice } from "@/lib/fuels";
import { getDataset, inMunicipality, inProvince, stats, withFuel } from "@/lib/stations";

export const revalidate = 1800;

// Sin pre-generar en el build: cada página se genera al primer acceso y se cachea 30 min
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ combustible: string; provincia: string; municipio: string }> };

async function load(p: Props["params"]) {
  const { combustible, provincia, municipio } = await p;
  const fuel = fuelBySlug(combustible);
  if (!fuel) return null;
  const d = await getDataset();
  const province = d.provinces.find((x) => x.slug === provincia);
  const muni = d.municipalitiesByProvince.get(provincia)?.find((m) => m.slug === municipio);
  if (!province || !muni) return null;
  return { fuel, d, province, muni };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await load(params);
  if (!r) return {};
  const st = stats(inMunicipality(r.d, r.province.slug, r.muni.slug), r.fuel.key);
  return {
    title: `${r.fuel.label} más ${r.fuel.cheap} en ${r.muni.name} hoy`,
    description: `Precio ${r.fuel.of} hoy en ${r.muni.name} (${r.province.name}): desde ${formatPrice(st.min)}. Compara ${st.count} gasolineras con precios oficiales.`,
    alternates: { canonical: `/${r.fuel.slug}/${r.province.slug}/${r.muni.slug}` },
  };
}

export default async function MunicipalityPage({ params }: Props) {
  const r = await load(params);
  if (!r) notFound();
  const { fuel, d, province, muni } = r;
  const all = inMunicipality(d, province.slug, muni.slug);
  const ranked = withFuel(all, fuel.key);
  const st = stats(all, fuel.key);
  const provAvg = stats(inProvince(d, province.slug), fuel.key).avg;

  return (
    <>
      <div className="breadcrumbs">
        <Link href="/">Inicio</Link> › <Link href={`/${fuel.slug}`}>{fuel.label}</Link> ›{" "}
        <Link href={`/${fuel.slug}/${province.slug}`}>{province.name}</Link> › {muni.name}
      </div>
      <h1>
        {fuel.label} más {fuel.cheap} en {muni.name} hoy
      </h1>
      <p className="lead">
        {st.count} gasolineras en {muni.name} ({province.name}).
        {st.avg != null && provAvg != null && (
          <>
            {" "}
            El precio medio aquí es {formatPrice(st.avg)}, {st.avg <= provAvg ? "por debajo" : "por encima"} de la media
            provincial ({formatPrice(provAvg)}).
          </>
        )}
      </p>
      <UpdatedBadge d={d} />
      <FuelTabs active={fuel} path={`/${province.slug}/${muni.slug}`} />
      <StatsRow s={st} scope={`en ${muni.name}`} />

      <AdSlot label="Anuncio superior" />

      <StationMap points={toMapPoints(ranked, fuel.key)} />

      <h2>Todas las gasolineras de {muni.name} por precio</h2>
      <StationTable rows={ranked} fuel={fuel.key} />

      <AdSlot label="Anuncio inferior" />

      <p>
        <Link href={`/${fuel.slug}/${province.slug}`}>← Ver todas las gasolineras de {province.name}</Link>
      </p>
    </>
  );
}
