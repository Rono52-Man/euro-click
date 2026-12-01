import { requireAdmin } from "../../lib/admin-auth";
import AdminClient from "./ui";

export const dynamic = "force-dynamic";

export default async function Admin() {
  const admin = await requireAdmin();
  return <AdminClient name={admin.email} />;
}
