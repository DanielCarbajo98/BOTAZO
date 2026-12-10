"use client";
import { useEffect, useRef } from "react";
import { ADSENSE_CLIENT } from "@/lib/site";

declare global {
  interface Window { adsbygoogle?: unknown[] }
}

/**
 * Hueco de anuncio. Sin NEXT_PUBLIC_ADSENSE_CLIENT muestra un recuadro de prueba
 * para ver la maquetación. Con él, pinta un bloque adaptable de AdSense.
 */
export default function AdSlot({ slot, label = "Publicidad" }: { slot?: string; label?: string }) {
  const ref = useRef<HTMLModElement>(null);
  useEffect(() => {
    if (!ADSENSE_CLIENT || !ref.current || ref.current.dataset.loaded) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      ref.current.dataset.loaded = "1";
    } catch {}
  }, []);

  if (!ADSENSE_CLIENT) {
    return (
      <div className="ad">
        <div className="ad-placeholder">{label} · hueco de anuncio</div>
      </div>
    );
  }
  return (
    <div className="ad">
      <ins
        ref={ref}
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}
