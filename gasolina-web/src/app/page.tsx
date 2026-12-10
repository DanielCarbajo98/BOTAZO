import NationalView from "@/components/NationalView";
import { DEFAULT_FUEL } from "@/lib/fuels";
import { getDataset } from "@/lib/stations";

export const revalidate = 1800;

export default async function Home() {
  const d = await getDataset();
  return <NationalView d={d} fuel={DEFAULT_FUEL} isHome />;
}
