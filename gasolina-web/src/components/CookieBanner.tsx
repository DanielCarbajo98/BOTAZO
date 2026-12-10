"use client";
import Script from "next/script";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ADSENSE_CLIENT } from "@/lib/site";

const KEY = "cookie-consent-v1";
type Consent = "all" | "necessary";

/**
 * Banner de consentimiento básico. Con "Aceptar" se cargan anuncios
 * personalizados; con "Solo necesarias" se piden anuncios no personalizados.
 * Para producción con mucho tráfico conviene sustituirlo por una CMP
 * certificada por Google (p. ej. la propia de AdSense "Privacidad y mensajes").
 */
export default function CookieBanner() {
  const [consent, setConsent] = useState<Consent | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const v = localStorage.getItem(KEY);
    if (v === "all" || v === "necessary") setConsent(v);
    setReady(true);
  }, []);

  const choose = (v: Consent) => {
    localStorage.setItem(KEY, v);
    setConsent(v);
  };

  return (
    <>
      {ADSENSE_CLIENT && consent && (
        <>
          {consent === "necessary" && (
            <Script id="ads-npa" strategy="afterInteractive">
              {`(window.adsbygoogle = window.adsbygoogle || []).requestNonPersonalizedAds = 1;`}
            </Script>
          )}
          <Script
            id="adsense"
            async
            strategy="afterInteractive"
            crossOrigin="anonymous"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}
          />
        </>
      )}
      {ready && !consent && (
        <div className="cookie" role="dialog" aria-label="Consentimiento de cookies">
          <strong>Usamos cookies</strong>
          <div>
            Utilizamos cookies propias y de terceros (Google) para mostrar publicidad, que es lo que mantiene
            esta web gratis. Puedes aceptarlas o usar solo las necesarias.{" "}
            <Link href="/privacidad">Más información</Link>.
          </div>
          <div className="row">
            <button className="btn" onClick={() => choose("all")}>Aceptar</button>
            <button className="btn secondary" onClick={() => choose("necessary")}>Solo necesarias</button>
          </div>
        </div>
      )}
    </>
  );
}
