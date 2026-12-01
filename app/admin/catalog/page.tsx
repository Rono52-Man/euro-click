import { requireAdmin } from "../../../lib/admin-auth";
import { getCatalog } from "../../../lib/catalog-settings";
import CatalogEditor from "./ui";
import "./catalog.css";

export const dynamic = "force-dynamic";
export default async function AdminCatalog() {
  await requireAdmin();
  return <CatalogEditor items={Object.values(await getCatalog())} />;
}
