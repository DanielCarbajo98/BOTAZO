import { formatPrice } from "@/lib/fuels";
import type { Stats } from "@/lib/stations";

export default function StatsRow({ s, scope }: { s: Stats; scope: string }) {
  const saving = s.min != null && s.avg != null ? (s.avg - s.min) * 50 : null;
  return (
    <div className="grid-stats">
      <div className="stat">
        <div className="k">Más barata</div>
        <div className="v cheap">{formatPrice(s.min)}</div>
        <div className="s">{scope}</div>
      </div>
      <div className="stat">
        <div className="k">Precio medio</div>
        <div className="v">{formatPrice(s.avg)}</div>
        <div className="s">{s.count.toLocaleString("es-ES")} gasolineras</div>
      </div>
      <div className="stat">
        <div className="k">Más cara</div>
        <div className="v pricey">{formatPrice(s.max)}</div>
        <div className="s">{scope}</div>
      </div>
      {saving != null && (
        <div className="stat">
          <div className="k">Ahorro llenando 50 L</div>
          <div className="v cheap">{saving.toLocaleString("es-ES", { maximumFractionDigits: 2, minimumFractionDigits: 2 })} €</div>
          <div className="s">vs. precio medio</div>
        </div>
      )}
    </div>
  );
}
