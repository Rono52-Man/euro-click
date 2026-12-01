import { env } from "cloudflare:workers";
import { isAdmin } from "../../../../lib/admin-auth";
import { sameOriginPost } from "../../../../lib/admin-session";
import { setMaintenanceMode, setPreviewPassword } from "../../../../lib/site-settings";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!sameOriginPost(request)) return new Response(null, { status: 403 });
  if (!await isAdmin()) return new Response(null, { status: 403 });
  const form = await request.formData().catch(() => null);
  const intent = String(form?.get("intent") ?? "");
  const url = new URL(request.url);
  if (!env.DB) return redirectTo(new URL("/admin?site=error", url));
  try {
    if (intent === "maintenance") {
      const enabled = form?.get("enabled");
      if (enabled !== "0" && enabled !== "1") return new Response(null, { status: 400 });
      await setMaintenanceMode(env.DB, enabled === "1");
      return redirectTo(new URL("/admin?site=maintenance", url));
    }
    if (intent === "preview-password") {
      const password = String(form?.get("password") ?? "");
      if (password.length < 8 || password.length > 200) return redirectTo(new URL("/admin?site=password-invalid", url));
      await setPreviewPassword(env.DB, password);
      return redirectTo(new URL("/admin?site=password", url));
    }
  } catch {
    return redirectTo(new URL("/admin?site=error", url));
  }
  return new Response(null, { status: 400 });
}

function redirectTo(location: URL) {
  return new Response(null, { status: 303, headers: { Location: location.href, "Cache-Control": "no-store" } });
}
