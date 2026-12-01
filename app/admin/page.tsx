import { env } from "cloudflare:workers";
import { requireAdmin } from "../../lib/admin-auth";
import { adminEmail } from "../../lib/admin-config";
import { listAdminDirectory } from "../../lib/admin-users";
import { describeSiteMode } from "../../lib/site-settings";
import SiteControls from "./site-controls";
import AdminClient from "./ui";

export const dynamic = "force-dynamic";

export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ site?: string; admins?: string }>;
}) {
  const admin = await requireAdmin();
  const query = await searchParams;
  const [mode, directory] = await Promise.all([
    describeSiteMode(env.DB, env.PREVIEW_PASSWORD),
    listAdminDirectory(env.DB, adminEmail()),
  ]);
  return (
    <AdminClient name={admin.email}>
      <SiteControls
        mode={mode}
        directory={directory}
        currentEmail={admin.email}
        site={query.site}
        admins={query.admins}
      />
    </AdminClient>
  );
}
