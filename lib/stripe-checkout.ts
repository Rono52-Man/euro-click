import { env } from "cloudflare:workers";
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "../db";
import { orders } from "../db/schema";

export const stripeOrigin = "https://api.stripe.com";
export function stripeMode() {
  const key = env.STRIPE_SECRET_KEY?.trim() ?? "";
  if (/^(sk|rk)_test_/.test(key)) return "test";
  if (/^(sk|rk)_live_/.test(key)) return "live";
  return null;
}
export function webhookConfigured() {
  return Boolean(env.STRIPE_WEBHOOK_SECRET?.trim().startsWith("whsec_"));
}

type StripeSession = {
  id: string;
  url: string | null;
  mode: string;
  livemode: boolean;
  payment_status: string;
  status: string;
  currency: string;
  amount_total: number;
  presentment_details?: {presentment_amount: number; presentment_currency: string};
  client_reference_id: string | null;
  metadata?: { site?: string };
};

async function stripeRequest<T>(path: string, init?: RequestInit, idempotencyKey?: string) {
  const headers = new Headers(init?.headers);
  headers.set("Authorization", "Bearer " + env.STRIPE_SECRET_KEY?.trim());
  if (idempotencyKey) headers.set("Idempotency-Key", idempotencyKey);
  const response = await fetch(stripeOrigin + path, { ...init, headers, signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error("Stripe request failed (" + response.status + ")");
  return response.json<T>();
}

export async function checkStripeAccess() {
  if (!stripeMode()) return false;
  try {
    await stripeRequest("/v1/checkout/sessions?limit=1");
    return true;
  } catch {
    return false;
  }
}

export async function createCheckout(order: { orderNumber: string; total: number; email: string }) {
  const origin = "https://euro-click.oved.chatgpt.site";
  const fields = new URLSearchParams({
    mode: "payment",
    "adaptive_pricing[enabled]": "false",
    success_url: origin + "/payment-result.html?session_id={CHECKOUT_SESSION_ID}",
    cancel_url: origin + "/payment-result.html?cancelled=1",
    client_reference_id: order.orderNumber,
    "metadata[site]": "euro-click",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": String(order.total * 100),
    "line_items[0][price_data][product_data][name]": "Euro Click — " + order.orderNumber,
  });
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(order.email)) fields.set("customer_email", order.email);
  const session = await stripeRequest<StripeSession>("/v1/checkout/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: fields,
  }, order.orderNumber);
  if (!session.url || new URL(session.url).origin !== "https://checkout.stripe.com") throw new Error("Missing Checkout URL");
  return session.url;
}

export async function readCheckout(id: string) {
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return null;
  return stripeRequest<StripeSession>("/v1/checkout/sessions/" + id);
}

export async function reconcileCheckout(session: StripeSession) {
  if (session.metadata?.site !== "euro-click" || session.mode !== "payment" ||
      !session.client_reference_id || session.currency !== "eur") return null;

  const [order] = await getDb().select({
    orderNumber: orders.orderNumber,
    total: orders.total,
    paymentStatus: orders.paymentStatus,
    itemsJson: orders.itemsJson,
    createdAt: orders.createdAt,
  }).from(orders).where(eq(orders.orderNumber, session.client_reference_id)).limit(1);

  const pending = session.livemode ? "pending" : "test_pending";
  const paid = session.livemode ? "paid" : "test_paid";
  if (!order || (order.total ?? 0) * 100 !== session.amount_total ||
      ![pending, paid].includes(order.paymentStatus)) return null;

  if (session.payment_status === "paid" && order.paymentStatus !== paid) {
    await getDb().update(orders).set({ paymentStatus: paid, updatedAt: new Date().toISOString() })
      .where(and(eq(orders.orderNumber, order.orderNumber), inArray(orders.paymentStatus, [pending])));
  }
  const confirmed = session.payment_status === "paid" || order.paymentStatus === paid;
  const items: unknown = JSON.parse(order.itemsJson);
  return {
    summary: confirmed ? {
      items: Array.isArray(items) ? items.filter((item): item is string => typeof item === "string" && !item.startsWith("הערה:")) : [],
      createdAt: order.createdAt,
      amount: session.presentment_details?.presentment_amount ?? session.amount_total,
      currency: session.presentment_details?.presentment_currency ?? session.currency,
    } : null,
    orderNumber: order.orderNumber,
    paid: confirmed,
    expired: session.status === "expired",
    test: !session.livemode,
  };
}

export async function verifyStripeWebhook(raw: string, header: string) {
  const secret = env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret || !webhookConfigured()) return false;
  const parts = header.split(",");
  const timestamp = parts.find(part => /^t=\d+$/.test(part))?.slice(2);
  if (!timestamp || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const content = encoder.encode(timestamp + "." + raw);
  for (const part of parts) {
    if (!/^v1=[0-9a-f]{64}$/i.test(part)) continue;
    const signature = Uint8Array.from(part.slice(3).match(/../g) ?? [], byte => parseInt(byte, 16));
    if (await crypto.subtle.verify("HMAC", key, signature, content)) return true;
  }
  return false;
}
