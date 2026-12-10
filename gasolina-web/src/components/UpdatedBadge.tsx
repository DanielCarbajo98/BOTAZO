import type { Dataset } from "@/lib/stations";

export default function UpdatedBadge({ d }: { d: Dataset }) {
  return (
    <>
      {d.updatedAt && <span className="updated">Precios actualizados: {d.updatedAt}</span>}
      {d.sample && (
        <div className="notice">
          <strong>Datos de ejemplo.</strong> Estás viendo precios ficticios de desarrollo (FUEL_USE_SAMPLE=1), no
          los del Ministerio.
        </div>
      )}
      {!d.sample && d.stations.length === 0 && (
        <div className="notice">
          Ahora mismo no podemos obtener los precios del Ministerio. Vuelve a intentarlo en unos minutos.
        </div>
      )}
    </>
  );
}
