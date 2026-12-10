export type FuelKey = "g95" | "g98" | "diesel" | "dieselPremium" | "glp";

export interface Fuel {
  key: FuelKey;
  slug: string;
  label: string;
  short: string;
  /** Con artículo contraído: "de la gasolina 95", "del diésel" */
  of: string;
  /** Concordancia: "barata" / "barato" */
  cheap: string;
  /** Campo en la respuesta de la API del Ministerio */
  apiField: string;
}

export const FUELS: Fuel[] = [
  { key: "g95", slug: "gasolina-95", label: "Gasolina 95", short: "G95", of: "de la gasolina 95", cheap: "barata", apiField: "Precio Gasolina 95 E5" },
  { key: "diesel", slug: "diesel", label: "Diésel (Gasóleo A)", short: "Diésel", of: "del diésel", cheap: "barato", apiField: "Precio Gasoleo A" },
  { key: "g98", slug: "gasolina-98", label: "Gasolina 98", short: "G98", of: "de la gasolina 98", cheap: "barata", apiField: "Precio Gasolina 98 E5" },
  { key: "dieselPremium", slug: "diesel-premium", label: "Diésel Premium", short: "Diésel+", of: "del diésel premium", cheap: "barato", apiField: "Precio Gasoleo Premium" },
  { key: "glp", slug: "glp", label: "GLP (Autogas)", short: "GLP", of: "del GLP (autogas)", cheap: "barato", apiField: "Precio Gases licuados del petróleo" },
];

export const DEFAULT_FUEL = FUELS[0];

export function fuelBySlug(slug: string): Fuel | undefined {
  return FUELS.find((f) => f.slug === slug);
}

export function formatPrice(p: number | null | undefined): string {
  if (p == null) return "—";
  return p.toLocaleString("es-ES", { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + " €";
}
