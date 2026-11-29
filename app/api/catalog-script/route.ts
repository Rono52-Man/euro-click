import { getCatalog } from "../../../lib/catalog-settings";

export const dynamic = "force-dynamic";
export async function GET() {
  const settings = await getCatalog();
  const publicSettings = Object.fromEntries(Object.values(settings).map(({id, price, active}) => [id, {price, active}]));
  return new Response("window.EC_PRICING=" + JSON.stringify(publicSettings) + ";", {
    headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-store" },
  });
}
