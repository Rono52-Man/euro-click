"use client";

import { usePathname } from "next/navigation";

const pages = [
  { path: "/admin", label: "הזמנות" },
  { path: "/admin/catalog", label: "מוצרים ומחירים" },
  { path: "/admin/stripe", label: "Stripe" },
];

export default function AdminSidebar({ signOut }: { signOut: string }) {
  const pathname = usePathname().replace(/\/$/, "");
  return <aside className="admin-sidebar">
    <div className="logo"><span dir="ltr">Euro Click</span><small>ניהול האתר</small></div>
    <nav aria-label="ניהול האתר">
      {pages.map(({ path, label }) => <a href={path} key={path}
        aria-current={pathname === path ? "page" : undefined}>{label}</a>)}
    </nav>
    <a className="admin-signout" href={signOut} target="_top">יציאה מהמערכת</a>
  </aside>;
}
