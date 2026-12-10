import type { Metadata } from "next";
import { Suspense } from "react";
import NearMe from "@/components/NearMe";

export const metadata: Metadata = {
  title: "Gasolineras más baratas cerca de mí",
  description: "Encuentra la gasolinera más barata cerca de tu ubicación ahora mismo, con precios oficiales actualizados.",
  alternates: { canonical: "/cerca" },
};

export default function CercaPage() {
  return (
    <>
      <h1>Gasolineras más baratas cerca de mí</h1>
      <p className="lead">Usamos tu ubicación solo en tu navegador para buscar gasolineras cercanas. No la guardamos.</p>
      <Suspense>
        <NearMe />
      </Suspense>
    </>
  );
}
