import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminSecrets } from "../lib/admin-auth";
import { ADMIN_COOKIE, readSession, safeAdminNext } from "../lib/admin-session";

export type ChatGPTUser = {
  userId: string;
  displayName: string;
  email: string;
  fullName: string | null;
};

export async function getChatGPTUser(): Promise<ChatGPTUser | null> {
  const secrets = adminSecrets();
  if (!secrets) return null;
  const jar = await cookies();
  const session = await readSession(jar.get(ADMIN_COOKIE)?.value, secrets);
  if (!session) return null;
  return { userId: "admin", displayName: session.email, email: session.email, fullName: null };
}

export async function requireChatGPTUser(returnTo: string): Promise<ChatGPTUser> {
  const user = await getChatGPTUser();
  if (user) return user;
  redirect(`/admin/login?next=${encodeURIComponent(safeAdminNext(returnTo))}`);
}
