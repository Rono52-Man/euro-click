"use client";

import { usePathname } from "next/navigation";

const pages = [
  { path: "/admin", label: "הזמנות" },
  { path: "/admin/catalog", label: "מוצרים ומחירים" },
  { path: "/admin/stripe", label: "Stripe" },
];

export default function AdminSidebar() {
  const pathname = usePathname().replace(/\/$/, "");
  return <aside className="admin-sidebar">
    <div className="logo"><span dir="ltr">Euro Click</span><small>ניהול האתר</small></div>
    <nav aria-label="ניהול האתר">
      {pages.map(({ path, label }) => <a href={path} key={path}
        aria-current={pathname === path ? "page" : undefined}>{label}</a>)}
    </nav>
    <form className="admin-signout" method="post" action="/api/admin/session">
      <input type="hidden" name="intent" value="logout" />
      <button type="submit">יציאה מהמערכת</button>
    </form>
  </aside>;
}
