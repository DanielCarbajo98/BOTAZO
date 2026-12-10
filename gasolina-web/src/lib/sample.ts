/**
 * Datos de EJEMPLO para desarrollo local cuando la API del Ministerio no está
 * disponible (FUEL_USE_SAMPLE=1). No son precios reales. La web muestra un
 * aviso visible cuando se usan.
 */
const PLACES: [prov: string, muni: string, lat: number, lon: number][] = [
  ["MADRID", "Madrid", 40.4168, -3.7038],
  ["MADRID", "Getafe", 40.3057, -3.7329],
  ["MADRID", "Rozas de Madrid (Las)", 40.4929, -3.8737],
  ["BARCELONA", "Barcelona", 41.3874, 2.1686],
  ["BARCELONA", "Hospitalet de Llobregat (L')", 41.3597, 2.0997],
  ["VALENCIA / VALÈNCIA", "València", 39.4699, -0.3763],
  ["SEVILLA", "Sevilla", 37.3891, -5.9845],
  ["MÁLAGA", "Málaga", 36.7213, -4.4214],
  ["PALMAS (LAS)", "Palmas de Gran Canaria (Las)", 28.1235, -15.4363],
  ["BALEARS (ILLES)", "Palma", 39.5696, 2.6502],
  ["CORUÑA (A)", "Coruña (A)", 43.3623, -8.4115],
  ["ZARAGOZA", "Zaragoza", 41.6488, -0.8891],
];
const BRANDS = ["REPSOL", "CEPSA", "BP", "GALP", "SHELL", "PLENOIL", "BALLENOIL", "PETROPRIX", "ALCAMPO", "CARREFOUR"];

function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

export function buildSampleResponse() {
  const r = rng(42);
  const list: Record<string, string>[] = [];
  let id = 1000;
  const fmt = (n: number) => n.toFixed(3).replace(".", ",");
  for (const [prov, muni, lat, lon] of PLACES) {
    for (let i = 0; i < 14; i++) {
      const brand = BRANDS[Math.floor(r() * BRANDS.length)];
      const lowCost = ["PLENOIL", "BALLENOIL", "PETROPRIX", "ALCAMPO", "CARREFOUR"].includes(brand);
      const base = 1.42 + r() * 0.2 - (lowCost ? 0.1 : 0) + (prov.includes("PALMAS") ? -0.3 : 0);
      list.push({
        IDEESS: String(id++),
        "Rótulo": brand,
        "Dirección": `CALLE DE EJEMPLO, ${i + 1}`,
        "C.P.": "00000",
        Localidad: muni.toUpperCase(),
        Municipio: muni,
        Provincia: prov,
        Latitud: fmt(lat + (r() - 0.5) * 0.12).replace(/(\d+),(\d+)/, "$1,$2"),
        "Longitud (WGS84)": fmt(lon + (r() - 0.5) * 0.12),
        Horario: r() > 0.5 ? "L-D: 24H" : "L-S: 07:00-22:00",
        "Precio Gasolina 95 E5": fmt(base),
        "Precio Gasolina 98 E5": r() > 0.3 ? fmt(base + 0.12 + r() * 0.05) : "",
        "Precio Gasoleo A": fmt(base - 0.04 + (r() - 0.5) * 0.06),
        "Precio Gasoleo Premium": r() > 0.4 ? fmt(base + 0.06) : "",
        "Precio Gases licuados del petróleo": r() > 0.8 ? fmt(0.85 + r() * 0.15) : "",
      });
    }
  }
  const now = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return {
    Fecha: `${p(now.getDate())}/${p(now.getMonth() + 1)}/${now.getFullYear()} ${now.getHours()}:${p(now.getMinutes())}:00`,
    ListaEESSPrecio: list,
    ResultadoConsulta: "OK",
  };
}
