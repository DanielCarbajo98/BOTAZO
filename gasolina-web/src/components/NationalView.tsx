import Link from "next/link";
import AdSlot from "./AdSlot";
import FuelTabs from "./FuelTabs";
import StatsRow from "./StatsRow";
import StationTable from "./StationTable";
import UpdatedBadge from "./UpdatedBadge";
import ProvincePicker from "./ProvincePicker";
import { formatPrice, type Fuel } from "@/lib/fuels";
import { provinceRanking, stats, withFuel, type Dataset } from "@/lib/stations";

export default function NationalView({ d, fuel, isHome }: { d: Dataset; fuel: Fuel; isHome?: boolean }) {
  const ranked = withFuel(d.stations, fuel.key);
  const st = stats(d.stations, fuel.key);
  const provinces = provinceRanking(d, fuel.key);
  return (
    <>
      <section className="hero">
        <h1>{isHome ? "¿Dónde está más barata la gasolina hoy?" : `Precio ${fuel.of} hoy en España`}</h1>
        <p className="lead">
          Compara {d.stations.length.toLocaleString("es-ES")} gasolineras de toda España con precios oficiales del
          Ministerio, actualizados cada 30 minutos.
        </p>
        <div className="hero-row">
          <Link href={`/cerca?c=${fuel.slug}`} className="btn">📍 Gasolineras baratas cerca de mí</Link>
          <ProvincePicker provinces={d.provinces} fuelSlug={fuel.slug} />
        </div>
      </section>

      <div style={{ marginTop: 16 }}>
        <UpdatedBadge d={d} />
      </div>
      <FuelTabs active={fuel} />
      <StatsRow s={st} scope="en España" />

      <AdSlot label="Anuncio superior" />

      <h2>Las 20 gasolineras más baratas de España · {fuel.label}</h2>
      <StationTable rows={ranked} fuel={fuel.key} showPlace limit={20} />

      <AdSlot label="Anuncio intermedio" />

      <h2>Precio medio {fuel.of} por provincia</h2>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th className="rank">#</th>
              <th>Provincia</th>
              <th className="num">Media</th>
              <th className="num hide-sm">Más barata</th>
            </tr>
          </thead>
          <tbody>
            {provinces.map((p, i) => (
              <tr key={p.slug}>
                <td className="rank">{i + 1}</td>
                <td>
                  <Link href={`/${fuel.slug}/${p.slug}`}>{p.name}</Link>
                  <div className="addr">{p.count} gasolineras</div>
                </td>
                <td className="num price">{formatPrice(p.avg)}</td>
                <td className="num hide-sm">{formatPrice(p.min)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
