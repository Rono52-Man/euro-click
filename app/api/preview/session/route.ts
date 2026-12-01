import { env } from "cloudflare:workers";
import { parseSessionSecret, issuePreviewSession, previewSessionCookie } from "../../../../lib/preview-session";
import { sameOriginPost } from "../../../../lib/admin-session";
import { checkPreviewPassword } from "../../../../lib/site-settings";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOriginPost(request)) return new Response(null, { status: 403 });
  const form = await request.formData().catch(() => null);
  const url = new URL(request.url);
  const secret = parseSessionSecret(env.ADMIN_SESSION_SECRET);
  if (!secret) return redirectTo(new URL("/preview-login?error=unconfigured", url));
  const result = await checkPreviewPassword(env.DB, env.PREVIEW_PASSWORD, String(form?.get("password") ?? ""));
  if (result !== "ok") return redirectTo(new URL(`/preview-login?error=${result}`, url));
  return redirectTo(new URL("/", url), previewSessionCookie(await issuePreviewSession(secret), url));
}

function redirectTo(location: URL, cookie?: string) {
  const headers = new Headers({ Location: location.href, "Cache-Control": "no-store" });
  if (cookie) headers.set("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}
