import { sessionIsActiveAdmin } from "./admin-users.ts";
import { ADMIN_COOKIE, parseAdminSecrets, readSession, type AdminSecrets } from "./admin-session.ts";
import { parseSessionSecret, PREVIEW_COOKIE, readPreviewSession } from "./preview-session.ts";
import { maintenanceEnabled } from "./site-settings.ts";

export type GateDecision = {
  block: boolean;
  banner: "admin" | "preview" | null;
};

const STATIC_FILE = /\.(?:css|js|mjs|map|woff2?|ttf|otf|eot|svg|png|jpe?g|webp|gif|ico|avif)$/i;

const OPEN_ROUTES = [
  "/admin/login",
  "/admin/logout",
  "/api/admin/session",
  "/preview-login",
  "/preview-logout",
  "/api/preview/session",
];

export function isStaticAsset(pathname: string): boolean {
  return pathname.startsWith("/_next/static/")
    || pathname.startsWith("/favicon")
    || pathname.startsWith("/images/")
    || pathname.startsWith("/assets/")
    || STATIC_FILE.test(pathname);
}

export function isWebhook(pathname: string): boolean {
  return pathname === "/api/stripe/webhook" || pathname.endsWith("/webhook") || pathname.includes("/webhook/");
}

export function isMaintenanceExempt(pathname: string): boolean {
  if (isStaticAsset(pathname) || isWebhook(pathname)) return true;
  return OPEN_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

export function gateDecision(input: {
  pathname: string;
  maintenance: boolean;
  admin: boolean;
  preview: boolean;
}): GateDecision {
  if (isStaticAsset(input.pathname) || isWebhook(input.pathname)) return { block: false, banner: null };
  if (!input.maintenance) return { block: false, banner: null };
  if (input.admin) return { block: false, banner: "admin" };
  if (input.preview) return { block: false, banner: "preview" };
  if (isMaintenanceExempt(input.pathname)) return { block: false, banner: null };
  return { block: true, banner: null };
}

export async function decideRequest(request: Request, env: {
  DB?: D1Database;
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
  ADMIN_SESSION_SECRET?: string;
}): Promise<GateDecision> {
  const pathname = new URL(request.url).pathname;
  if (isStaticAsset(pathname) || isWebhook(pathname)) return { block: false, banner: null };
  const maintenance = await maintenanceEnabled(env.DB);
  if (!maintenance) return gateDecision({ pathname, maintenance, admin: false, preview: false });
  const secrets = parseAdminSecrets({
    email: env.ADMIN_EMAIL,
    password: env.ADMIN_PASSWORD,
    sessionSecret: env.ADMIN_SESSION_SECRET,
  });
  const admin = secrets ? await requestHasAdmin(request, env.DB, secrets) : false;
  const preview = !admin && await requestHasPreview(request, env.ADMIN_SESSION_SECRET);
  return gateDecision({ pathname, maintenance, admin, preview });
}

async function requestHasAdmin(request: Request, db: D1Database | undefined, secrets: AdminSecrets): Promise<boolean> {
  const session = await readSession(readCookie(request, ADMIN_COOKIE), secrets);
  if (!session) return false;
  return sessionIsActiveAdmin(db, session.email, secrets.email);
}

async function requestHasPreview(request: Request, secret: string | undefined): Promise<boolean> {
  const sessionSecret = parseSessionSecret(secret);
  if (!sessionSecret) return false;
  return (await readPreviewSession(readCookie(request, PREVIEW_COOKIE), sessionSecret)) !== null;
}

function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie");
  if (!header) return undefined;
  for (const piece of header.split(";")) {
    const trimmed = piece.trim();
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    if (trimmed.slice(0, eq) === name) return trimmed.slice(eq + 1);
  }
  return undefined;
}
