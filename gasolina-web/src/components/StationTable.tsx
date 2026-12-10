import { formatPrice, type FuelKey } from "@/lib/fuels";
import type { Station } from "@/lib/stations";

export interface Row extends Station {
  distanceKm?: number;
}

function tone(p: number, min: number, max: number) {
  if (max - min < 0.005) return "cheap";
  const t = (p - min) / (max - min);
  return t < 0.33 ? "cheap" : t < 0.66 ? "mid" : "pricey";
}

export default function StationTable({
  rows,
  fuel,
  showPlace = false,
  limit,
}: {
  rows: Row[];
  fuel: FuelKey;
  showPlace?: boolean;
  limit?: number;
}) {
  const list = limit ? rows.slice(0, limit) : rows;
  if (!list.length) return <p className="lead">No hay gasolineras con este combustible aquí.</p>;
  const min = rows[0].prices[fuel]!;
  const max = rows[rows.length - 1].prices[fuel]!;
  const hasDist = list.some((r) => r.distanceKm != null);
  return (
    <div className="card">
      <table className="table">
        <thead>
          <tr>
            <th className="rank">#</th>
            <th>Gasolinera</th>
            {hasDist && <th className="num hide-sm">Distancia</th>}
            <th className="num">Precio</th>
          </tr>
        </thead>
        <tbody>
          {list.map((s, i) => {
            const p = s.prices[fuel]!;
            const diff = p - min;
            return (
              <tr key={s.id}>
                <td className="rank">{i + 1}</td>
                <td>
                  <div className="brand">{s.brand}</div>
                  <div className="addr">
                    {s.address}
                    {showPlace ? ` · ${s.municipality} (${s.province})` : s.locality && s.locality !== s.municipality ? ` · ${s.locality}` : ""}
                  </div>
                  <div className="addr">
                    {s.schedule}{" "}
                    <a
                      className="maps-link"
                      href={`https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lon}`}
                      target="_blank"
                      rel="noopener nofollow"
                    >
                      Cómo llegar →
                    </a>
                  </div>
                </td>
                {hasDist && <td className="num hide-sm">{s.distanceKm?.toFixed(1)} km</td>}
                <td className="num">
                  <div className={`price ${tone(p, min, max)}`}>{formatPrice(p)}</div>
                  {diff > 0.0005 && <div className="diff">+{(diff * 100).toFixed(1)} cts</div>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
