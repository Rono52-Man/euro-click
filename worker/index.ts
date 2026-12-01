import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";
import { decideRequest, isMaintenanceExempt, type GateDecision } from "../lib/maintenance-gate";
import { underConstructionResponse, withMaintenanceBanner } from "../lib/maintenance-page";
import { routeCleanHtml } from "../lib/public-html-routes";

function isAppPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/")
    || pathname.startsWith("/api/")
    || pathname === "/preview-login" || pathname.startsWith("/preview-login/")
    || pathname === "/preview-logout" || pathname.startsWith("/preview-logout/")
    || pathname.startsWith("/_next/");
}

// Public HTML is an asset. Serve it from the binding so `/` stays the
// homepage, and so a preview or admin banner can be added to the file.
async function fetchPublicAsset(request: Request, env: Cloudflare.Env): Promise<Response | null> {
  if (!env.ASSETS || isAppPath(new URL(request.url).pathname)) return null;
  try {
    const asset = await env.ASSETS.fetch(request);
    if (asset.status === 404) return null;
    return asset;
  } catch {
    return null;
  }
}

function routeRequest(request: Request): Request | Response {
  if (request.method !== "GET" && request.method !== "HEAD") return request;
  const url = new URL(request.url);
  const routed = routeCleanHtml(url.pathname);
  if (!routed) return request;
  if (routed.type === "redirect") {
    url.pathname = routed.pathname;
    return Response.redirect(url.toString(), 301);
  }
  url.pathname = routed.file;
  return new Request(url, request);
}

const worker = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    const url = new URL(request.url);
    let decision: GateDecision;
    try {
      decision = await decideRequest(request, env);
    } catch {
      decision = {
        block: !isMaintenanceExempt(url.pathname),
        banner: null,
      };
    }
    if (decision.block) return underConstructionResponse(request);

    const asset = await fetchPublicAsset(request, env);
    if (asset) return decision.banner ? withMaintenanceBanner(asset, decision.banner) : asset;

    const routed = routeRequest(request);
    if (routed instanceof Response) return routed;
    request = routed;
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    let response = await runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
    if (url.pathname === "/preview-login" || url.pathname.startsWith("/preview-login/")) {
      const headers = new Headers(response.headers);
      headers.set("X-Robots-Tag", "noindex, nofollow");
      headers.set("Cache-Control", "no-store");
      response = new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }
    if (decision.banner) return withMaintenanceBanner(response, decision.banner);
    return response;
  },
};

export default worker;
