import { env } from "cloudflare:workers";
import { adminEmail } from "../../../../lib/admin-config";
import { isAdmin } from "../../../../lib/admin-auth";
import { addAdminUser, removeAdminUser, updateAdminPassword, type AdminMutation } from "../../../../lib/admin-users";
import { sameOriginPost } from "../../../../lib/admin-session";

export const dynamic = "force-dynamic";

const notice: Record<string, Record<AdminMutation, string>> = {
  add: { ok: "added", exists: "exists", invalid: "invalid", protected: "protected", missing: "missing", error: "error" },
  password: { ok: "updated", exists: "exists", invalid: "invalid", protected: "protected", missing: "missing", error: "error" },
  remove: { ok: "removed", exists: "exists", invalid: "invalid", protected: "protected", missing: "missing", error: "error" },
};

export async function POST(request: Request) {
  if (!sameOriginPost(request)) return new Response(null, { status: 403 });
  if (!await isAdmin()) return new Response(null, { status: 403 });
  const form = await request.formData().catch(() => null);
  const intent = String(form?.get("intent") ?? "");
  const url = new URL(request.url);
  if (!env.DB || (intent !== "add" && intent !== "password" && intent !== "remove")) {
    return intent === "add" || intent === "password" || intent === "remove"
      ? redirectTo(new URL("/admin?admins=error", url))
      : new Response(null, { status: 400 });
  }
  const primary = adminEmail();
  let result: AdminMutation = "error";
  if (intent === "add") {
    result = await addAdminUser(env.DB, {
      name: String(form?.get("name") ?? ""),
      email: String(form?.get("email") ?? ""),
      password: String(form?.get("password") ?? ""),
    }, primary);
  } else if (intent === "password") {
    result = await updateAdminPassword(env.DB, String(form?.get("email") ?? ""), String(form?.get("password") ?? ""), primary);
  } else {
    result = await removeAdminUser(env.DB, String(form?.get("email") ?? ""), primary);
  }
  return redirectTo(new URL(`/admin?admins=${notice[intent][result]}#admins`, url));
}

function redirectTo(location: URL) {
  return new Response(null, { status: 303, headers: { Location: location.href, "Cache-Control": "no-store" } });
}
