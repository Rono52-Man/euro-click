import { adminEmail } from "../../../../lib/admin-config";
import { getChatGPTUser } from "../../../chatgpt-auth";
import { getCatalog, saveCatalog } from "../../../../lib/catalog-settings";

async function authorized() {
  return (await getChatGPTUser())?.email.toLowerCase() === adminEmail();
}
export async function GET() {
  if (!await authorized()) return new Response(null, { status: 403 });
  return Response.json(Object.values(await getCatalog()), { headers: { "Cache-Control": "no-store" } });
}
export async function PATCH(request: Request) {
  if (!await authorized()) return new Response(null, { status: 403 });
  if (request.headers.get("origin") !== new URL(request.url).origin) return new Response(null, { status: 403 });
  const input = await request.json<{id?: unknown; price?: unknown; active?: unknown}>().catch(() => null);
  if (!input || !await saveCatalog(input.id, input.price, input.active)) return new Response(null, { status: 400 });
  return new Response(null, { status: 204 });
}
