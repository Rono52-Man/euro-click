import { readCheckout, reconcileCheckout } from "../../../../lib/stripe-checkout";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("session_id") ?? "";
  try {
    const session = await readCheckout(id);
    const order = session && await reconcileCheckout(session);
    if (!order) return new Response(null, { status: 404 });
    return Response.json(order, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return new Response(null, { status: 503 });
  }
}
