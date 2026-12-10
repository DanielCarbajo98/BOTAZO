"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="notice" style={{ marginTop: 32 }}>
      <strong>No hemos podido cargar los precios ahora mismo.</strong> El servicio del Ministerio puede estar
      saturado. <button className="btn secondary" onClick={reset}>Reintentar</button>
    </div>
  );
}
