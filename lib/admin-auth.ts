import { env } from "cloudflare:workers";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionIsActiveAdmin } from "./admin-users";
import { ADMIN_COOKIE, parseAdminSecrets, readSession, sameEmail, type AdminSecrets } from "./admin-session";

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
  const session = await readSession(jar.get(ADMIN_COOKIE)?.value, secrets);
  if (!session) return null;
  if (!await sessionIsActiveAdmin(env.DB, session.email, secrets.email)) return null;
  return { email: (await sameEmail(session.email, secrets.email)) ? secrets.email : session.email };
}

export async function requireAdmin(): Promise<{ email: string }> {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
