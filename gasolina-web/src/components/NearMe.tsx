"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import AdSlot from "./AdSlot";
import StationMap from "./StationMap";
import { DEFAULT_FUEL, FUELS, fuelBySlug, formatPrice } from "@/lib/fuels";

interface S {
  id: string;
  brand: string;
  address: string;
  municipality: string;
  lat: number;
  lon: number;
  schedule: string;
  prices: Record<string, number>;
  distanceKm: number;
}

export default function NearMe() {
  const params = useSearchParams();
  const [fuelSlug, setFuelSlug] = useState(fuelBySlug(params.get("c") || "")?.slug ?? DEFAULT_FUEL.slug);
  const [radius, setRadius] = useState(10);
  const [pos, setPos] = useState<[number, number] | null>(null);
  const [rows, setRows] = useState<S[] | null>(null);
  const [updatedAt, setUpdatedAt] = useState("");
  const [status, setStatus] = useState<"idle" | "locating" | "loading" | "error">("idle");
  const [error, setError] = useState("");
  const fuel = fuelBySlug(fuelSlug)!;

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus("error");
      setError("Tu navegador no permite geolocalización.");
      return;
    }
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (p) => setPos([p.coords.latitude, p.coords.longitude]),
      () => {
        setStatus("error");
        setError("No hemos podido obtener tu ubicación. Revisa los permisos o elige tu provincia en la portada.");
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 },
    );
  }, []);

  useEffect(() => {
    if (!pos) return;
    setStatus("loading");
    fetch(`/api/cerca?lat=${pos[0]}&lon=${pos[1]}&radio=${radius}&c=${fuelSlug}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.error) throw new Error(j.error);
        setRows(j.stations);
        setUpdatedAt(j.updatedAt);
        setStatus("idle");
      })
      .catch((e) => {
        setStatus("error");
        setError(String(e.message || e));
      });
  }, [pos, radius, fuelSlug]);

  const points = useMemo(
    () =>
      (rows ?? []).map((s) => ({
        id: s.id,
        lat: s.lat,
        lon: s.lon,
        price: s.prices[fuel.key],
        label: `<strong>${s.brand.replace(/</g, "&lt;")}</strong><br>${formatPrice(s.prices[fuel.key])} · ${s.distanceKm.toFixed(1)} km`,
      })),
    [rows, fuel.key],
  );

  const min = rows?.[0]?.prices[fuel.key];

  return (
    <>
      <div className="hero-row" style={{ margin: "12px 0" }}>
        <button className="btn" onClick={locate} disabled={status === "locating" || status === "loading"}>
          📍 {pos ? "Actualizar ubicación" : "Usar mi ubicación"}
        </button>
        <select className="select" value={fuelSlug} onChange={(e) => setFuelSlug(e.target.value)} aria-label="Combustible">
          {FUELS.map((f) => (
            <option key={f.slug} value={f.slug}>{f.label}</option>
          ))}
        </select>
        <select className="select" value={radius} onChange={(e) => setRadius(Number(e.target.value))} aria-label="Radio">
          {[3, 5, 10, 20, 30, 50].map((r) => (
            <option key={r} value={r}>{r} km</option>
          ))}
        </select>
      </div>

      {status === "locating" && <p className="lead">Obteniendo tu ubicación…</p>}
      {status === "loading" && <p className="lead">Buscando gasolineras…</p>}
      {status === "error" && <div className="notice">{error}</div>}
      {updatedAt && <span className="updated">Precios actualizados: {updatedAt}</span>}

      {rows && rows.length === 0 && <p className="lead">No hay gasolineras con {fuel.label} en {radius} km. Prueba a ampliar el radio.</p>}

      {rows && rows.length > 0 && (
        <>
          <StationMap points={points} center={pos ?? undefined} />
          <AdSlot label="Anuncio" />
          <div className="card">
            <table className="table">
              <thead>
                <tr>
                  <th className="rank">#</th>
                  <th>Gasolinera</th>
                  <th className="num">Distancia</th>
                  <th className="num">Precio</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s, i) => (
                  <tr key={s.id}>
                    <td className="rank">{i + 1}</td>
                    <td>
                      <div className="brand">{s.brand}</div>
                      <div className="addr">{s.address} · {s.municipality}</div>
                      <a className="maps-link" target="_blank" rel="noopener nofollow"
                        href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}`}>Cómo llegar →</a>
                    </td>
                    <td className="num">{s.distanceKm.toFixed(1)} km</td>
                    <td className="num">
                      <div className={`price ${i === 0 ? "cheap" : ""}`}>{formatPrice(s.prices[fuel.key])}</div>
                      {min != null && s.prices[fuel.key] - min > 0.0005 && (
                        <div className="diff">+{((s.prices[fuel.key] - min) * 100).toFixed(1)} cts</div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {!pos && status === "idle" && (
        <p className="lead">
          ¿Prefieres no compartir ubicación? <Link href={`/${fuelSlug}`}>Busca por provincia</Link>.
        </p>
      )}
    </>
  );
}
