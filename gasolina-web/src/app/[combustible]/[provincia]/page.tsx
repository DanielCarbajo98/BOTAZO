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
import { getDataset, inProvince, stats, withFuel } from "@/lib/stations";

export const revalidate = 1800;

// Sin pre-generar en el build: cada página se genera al primer acceso y se cachea 30 min
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ combustible: string; provincia: string }> };

async function load(p: Props["params"]) {
  const { combustible, provincia } = await p;
  const fuel = fuelBySlug(combustible);
  if (!fuel) return null;
  const d = await getDataset();
  const province = d.provinces.find((x) => x.slug === provincia);
  if (!province) return null;
  return { fuel, d, province };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await load(params);
  if (!r) return {};
  const st = stats(inProvince(r.d, r.province.slug), r.fuel.key);
  return {
    title: `Precio ${r.fuel.label} hoy en ${r.province.name} · gasolineras más baratas`,
    description: `${r.fuel.label} en ${r.province.name} hoy: desde ${formatPrice(st.min)} (media ${formatPrice(st.avg)}). Ranking de ${st.count} gasolineras con precios oficiales actualizados.`,
    alternates: { canonical: `/${r.fuel.slug}/${r.province.slug}` },
  };
}

export default async function ProvincePage({ params }: Props) {
  const r = await load(params);
  if (!r) notFound();
  const { fuel, d, province } = r;
  const all = inProvince(d, province.slug);
  const ranked = withFuel(all, fuel.key);
  const st = stats(all, fuel.key);
  const munis = d.municipalitiesByProvince.get(province.slug) ?? [];

  return (
    <>
      <div className="breadcrumbs">
        <Link href="/">Inicio</Link> › <Link href={`/${fuel.slug}`}>{fuel.label}</Link> › {province.name}
      </div>
      <h1>
        Precio {fuel.of} hoy en {province.name}
      </h1>
      <p className="lead">
        Las gasolineras más baratas de {province.name}, ordenadas por precio.
      </p>
      <UpdatedBadge d={d} />
      <FuelTabs active={fuel} path={`/${province.slug}`} />
      <StatsRow s={st} scope={`en ${province.name}`} />

      <StationMap points={toMapPoints(ranked, fuel.key)} />

      <AdSlot label="Anuncio superior" />

      <h2>Top 50 gasolineras más baratas en {province.name}</h2>
      <StationTable rows={ranked} fuel={fuel.key} showPlace={false} limit={50} />

      <AdSlot label="Anuncio intermedio" />

      <h2>Gasolineras por municipio en {province.name}</h2>
      <ul className="places">
        {munis.map((m) => (
          <li key={m.slug}>
            <Link href={`/${fuel.slug}/${province.slug}/${m.slug}`}>{m.name}</Link>
            <span className="c">{m.count}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
