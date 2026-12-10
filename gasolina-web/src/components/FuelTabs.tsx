import Link from "next/link";
import { FUELS, type Fuel } from "@/lib/fuels";

/** Pestañas de combustible; `path` es el resto de la URL tras el combustible */
export default function FuelTabs({ active, path = "" }: { active: Fuel; path?: string }) {
  return (
    <nav className="tabs" aria-label="Combustible">
      {FUELS.map((f) => (
        <Link key={f.key} href={`/${f.slug}${path}`} className={`tab${f.key === active.key ? " active" : ""}`}>
          {f.label}
        </Link>
      ))}
    </nav>
  );
}
