/** "Valencia / València" -> "valencia" (para nombres bilingües usamos el primero) */
export function placeSlug(name: string): string {
  return slugify(name.split("/")[0]);
}

export function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const LOWER = new Set(["de", "del", "la", "las", "el", "los", "y", "i", "d", "l", "en", "a"]);

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(/(\s+|-|\/)/)
    .map((w, i) => {
      if (!w.trim() || w === "-" || w === "/") return w;
      if (i > 0 && LOWER.has(w)) return w;
      // l'Hospitalet, d'Urgell
      const m = w.match(/^([ld]')(.+)$/);
      if (m) return m[1] + m[2].charAt(0).toUpperCase() + m[2].slice(1);
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join("");
}

/**
 * El Ministerio publica nombres como "PALMAS (LAS)", "Rozas de Madrid (Las)"
 * o "BALEARS (ILLES)". Los convertimos a "Las Palmas", "Las Rozas de Madrid"...
 */
export function prettyPlace(raw: string): string {
  const s = raw.trim();
  const m = s.match(/^(.*?)\s*\(([^)]+)\)$/);
  const name = m ? `${m[2]}${m[2].endsWith("'") ? "" : " "}${m[1]}` : s;
  const t = titleCase(name);
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function prettyBrand(raw: string): string {
  const s = raw.trim();
  if (!s) return "Gasolinera";
  // Las marcas cortas (BP, GALP, CEPSA...) se quedan en mayúsculas
  if (s.length <= 5) return s.toUpperCase();
  return titleCase(s);
}
