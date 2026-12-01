import { adminSecrets } from "../../../../lib/admin-auth";
import {
  clearSessionCookie,
  credentialsMatch,
  issueSession,
  safeAdminNext,
  sameOriginPost,
  sessionCookie,
} from "../../../../lib/admin-session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOriginPost(request)) return new Response(null, { status: 403 });
  const form = await request.formData().catch(() => null);
  const intent = String(form?.get("intent") ?? "login");
  const url = new URL(request.url);
  if (intent === "logout") {
    return redirectTo(new URL("/admin/login", url), clearSessionCookie(url));
  }
  const secrets = adminSecrets();
  if (!secrets) return redirectTo(new URL("/admin/login?error=unconfigured", url));
  const email = String(form?.get("email") ?? "");
  const password = String(form?.get("password") ?? "");
  if (!await credentialsMatch(email, password, secrets)) {
    return redirectTo(new URL("/admin/login?error=invalid", url));
  }
  const destination = new URL(safeAdminNext(String(form?.get("next") ?? "")), url);
  return redirectTo(destination, sessionCookie(await issueSession(secrets), url));
}

function redirectTo(location: URL, cookie?: string) {
  const headers = new Headers({ Location: location.href, "Cache-Control": "no-store" });
  if (cookie) headers.set("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}
