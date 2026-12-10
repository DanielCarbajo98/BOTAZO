import { ADSENSE_CLIENT } from "@/lib/site";

export const dynamic = "force-static";

/** ads.txt que exige AdSense: se genera a partir de NEXT_PUBLIC_ADSENSE_CLIENT */
export function GET() {
  const pub = ADSENSE_CLIENT.replace(/^ca-/, "");
  const body = pub ? `google.com, ${pub}, DIRECT, f08c47fec0942fa0\n` : "";
  return new Response(body, { headers: { "Content-Type": "text/plain" } });
}
