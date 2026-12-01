import { env } from "cloudflare:workers";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, parseAdminSecrets, readSession, type AdminSecrets } from "./admin-session";

export function adminSecrets(): AdminSecrets | null {
  return parseAdminSecrets({
    email: env.ADMIN_EMAIL,
    password: env.ADMIN_PASSWORD,
    sessionSecret: env.ADMIN_SESSION_SECRET,
  });
}

export async function isAdmin(): Promise<boolean> {
  return (await currentAdmin()) !== null;
}

export async function currentAdmin(): Promise<{ email: string } | null> {
  const secrets = adminSecrets();
  if (!secrets) return null;
  const jar = await cookies();
  return readSession(jar.get(ADMIN_COOKIE)?.value, secrets);
}

export async function requireAdmin(): Promise<{ email: string }> {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
