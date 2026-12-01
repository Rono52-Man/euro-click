import { redirect } from "next/navigation";
import { currentAdmin } from "../lib/admin-auth";
import { safeAdminNext } from "../lib/admin-session";

export type ChatGPTUser = {
  userId: string;
  displayName: string;
  email: string;
  fullName: string | null;
};

export async function getChatGPTUser(): Promise<ChatGPTUser | null> {
  const admin = await currentAdmin();
  if (!admin) return null;
  return { userId: "admin", displayName: admin.email, email: admin.email, fullName: null };
}

export async function requireChatGPTUser(returnTo: string): Promise<ChatGPTUser> {
  const user = await getChatGPTUser();
  if (user) return user;
  redirect(`/admin/login?next=${encodeURIComponent(safeAdminNext(returnTo))}`);
}
