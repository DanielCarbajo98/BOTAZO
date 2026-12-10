import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import CookieBanner from "@/components/CookieBanner";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} · Precio de la gasolina hoy en España, gasolineras más baratas`,
    template: `%s · ${SITE_NAME}`,
  },
  description:
    "Compara el precio de la gasolina y el diésel hoy en todas las gasolineras de España. Datos oficiales del Ministerio actualizados cada 30 minutos.",
  openGraph: { siteName: SITE_NAME, locale: "es_ES", type: "website" },
};

export const viewport: Viewport = { themeColor: "#0a7d4f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <header className="header">
          <div className="container">
            <Link href="/" className="logo">
              {SITE_NAME.replace(/Hoy$/, "")}
              <span>{SITE_NAME.endsWith("Hoy") ? "Hoy" : ""}</span>
            </Link>
            <nav className="nav">
              <Link href="/cerca">Cerca de mí</Link>
              <Link href="/diesel">Diésel</Link>
            </nav>
          </div>
        </header>
        <main className="container">{children}</main>
        <footer className="footer">
          <div className="container">
            <p>
              Precios oficiales del{" "}
              <a href="https://geoportalgasolineras.es/" target="_blank" rel="noopener">
                Ministerio para la Transición Ecológica y el Reto Demográfico
              </a>
              , que las gasolineras están obligadas a comunicar. Se actualizan cada 30 minutos. Comprueba siempre el
              precio en el surtidor.
            </p>
            <p>
              © {new Date().getFullYear()} {SITE_NAME} · <Link href="/privacidad">Privacidad y cookies</Link>
            </p>
          </div>
        </footer>
        <CookieBanner />
      </body>
    </html>
  );
}
