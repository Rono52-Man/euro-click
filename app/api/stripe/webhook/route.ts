import { readCheckout, reconcileCheckout, verifyStripeWebhook, webhookConfigured } from "../../../../lib/stripe-checkout";

export async function POST(request: Request) {
  if (!webhookConfigured()) return new Response(null, { status: 503 });
  const raw = await request.text();
  if (!await verifyStripeWebhook(raw, request.headers.get("Stripe-Signature") ?? "")) {
    return new Response(null, { status: 400 });
  }
  const event = JSON.parse(raw);
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const object = event.data?.object;
    if (object?.metadata?.site === "euro-click" && typeof object.id === "string") {
      const session = await readCheckout(object.id);
      if (session) await reconcileCheckout(session);
    }
  }
  return Response.json({ received: true });
}
