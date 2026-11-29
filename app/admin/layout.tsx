import { adminEmail } from "../../lib/admin-config";
import type { Metadata } from "next";
import { chatGPTSignOutPath, getChatGPTUser } from "../chatgpt-auth";
import AdminSidebar from "./sidebar";
import "./admin.css";
import "./admin-premium.css";
import "./shell.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "ניהול האתר | Euro Click" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getChatGPTUser();
  const isAdmin = user?.email.toLowerCase() === adminEmail();
  return <div className={isAdmin ? "admin admin-shell" : "admin-shell admin-denied"} dir="rtl" lang="he">
    {isAdmin && <AdminSidebar signOut={chatGPTSignOutPath("/admin")} />}
    {children}
  </div>;
}
