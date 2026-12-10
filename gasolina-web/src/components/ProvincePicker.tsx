"use client";
import { useRouter } from "next/navigation";
import type { Place } from "@/lib/stations";

export default function ProvincePicker({ provinces, fuelSlug }: { provinces: Place[]; fuelSlug: string }) {
  const router = useRouter();
  return (
    <select
      className="select"
      defaultValue=""
      aria-label="Elige provincia"
      onChange={(e) => e.target.value && router.push(`/${fuelSlug}/${e.target.value}`)}
    >
      <option value="" disabled>
        Elige tu provincia…
      </option>
      {provinces.map((p) => (
        <option key={p.slug} value={p.slug}>
          {p.name}
        </option>
      ))}
    </select>
  );
}
