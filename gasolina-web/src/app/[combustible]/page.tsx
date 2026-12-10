import type { Metadata } from "next";
import { notFound } from "next/navigation";
import NationalView from "@/components/NationalView";
import { FUELS, fuelBySlug } from "@/lib/fuels";
import { getDataset } from "@/lib/stations";

export const revalidate = 1800;
export const dynamicParams = false;

export function generateStaticParams() {
  return FUELS.map((f) => ({ combustible: f.slug }));
}

type Props = { params: Promise<{ combustible: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const fuel = fuelBySlug((await params).combustible);
  if (!fuel) return {};
  return {
    title: `Precio ${fuel.label} hoy en España · gasolineras más baratas`,
    description: `Precio ${fuel.of} hoy en España: ranking de gasolineras más baratas y media por provincia. Datos oficiales actualizados cada 30 minutos.`,
    alternates: { canonical: `/${fuel.slug}` },
  };
}

export default async function FuelPage({ params }: Props) {
  const fuel = fuelBySlug((await params).combustible);
  if (!fuel) notFound();
  const d = await getDataset();
  return <NationalView d={d} fuel={fuel} />;
}
