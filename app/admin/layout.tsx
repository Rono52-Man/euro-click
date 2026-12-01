import { currentAdmin } from "../../lib/admin-auth";
import type { Metadata } from "next";
import AdminSidebar from "./sidebar";
import "./admin.css";
import "./admin-premium.css";
import "./shell.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "ניהול האתר | יורו קליק", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await currentAdmin();
  return <div className={admin ? "admin admin-shell" : "admin-shell admin-denied"} dir="rtl" lang="he">
    {admin ? <AdminSidebar /> : null}
    {children}
  </div>;
}
