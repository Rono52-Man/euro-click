import { env } from "cloudflare:workers";
import { adminSecrets } from "../../../../lib/admin-auth";
import { authenticateAdminUser, normalizeEmail } from "../../../../lib/admin-users";
import {
  clearSessionCookie,
  credentialsMatch,
  issueAdminSession,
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
  let sessionEmail: string | null = null;
  if (await credentialsMatch(email, password, secrets)) {
    sessionEmail = secrets.email;
  } else if (env.DB && password.length <= 1024 && normalizeEmail(email) !== secrets.email) {
    const member = await authenticateAdminUser(env.DB, email, password);
    sessionEmail = member?.email ?? null;
  }
  if (!sessionEmail) return redirectTo(new URL("/admin/login?error=invalid", url));
  const destination = new URL(safeAdminNext(String(form?.get("next") ?? "")), url);
  return redirectTo(destination, sessionCookie(await issueAdminSession(sessionEmail, secrets.sessionSecret), url));
}

function redirectTo(location: URL, cookie?: string) {
  const headers = new Headers({ Location: location.href, "Cache-Control": "no-store" });
  if (cookie) headers.set("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}
