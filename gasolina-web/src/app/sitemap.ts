import type { MetadataRoute } from "next";
import { FUELS } from "@/lib/fuels";
import { SITE_URL } from "@/lib/site";
import { getDataset } from "@/lib/stations";

export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const urls: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "hourly", priority: 1 },
    { url: `${SITE_URL}/cerca`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ];
  let d;
  try {
    d = await getDataset();
  } catch {
    return urls;
  }
  for (const f of FUELS) {
    urls.push({ url: `${SITE_URL}/${f.slug}`, lastModified: now, changeFrequency: "hourly", priority: 0.9 });
    for (const p of d.provinces) {
      urls.push({ url: `${SITE_URL}/${f.slug}/${p.slug}`, lastModified: now, changeFrequency: "hourly", priority: 0.8 });
      // Páginas de municipio solo para gasolina 95 y diésel (las más buscadas)
      if (f.key === "g95" || f.key === "diesel") {
        for (const m of d.municipalitiesByProvince.get(p.slug) ?? []) {
          urls.push({ url: `${SITE_URL}/${f.slug}/${p.slug}/${m.slug}`, lastModified: now, changeFrequency: "daily", priority: 0.6 });
        }
      }
    }
  }
  return urls;
}
