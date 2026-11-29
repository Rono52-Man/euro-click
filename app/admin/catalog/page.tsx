import { adminEmail } from "../../../lib/admin-config";
import { requireChatGPTUser } from "../../chatgpt-auth";
import { getCatalog } from "../../../lib/catalog-settings";
import CatalogEditor from "./ui";
import "./catalog.css";

export const dynamic = "force-dynamic";
export default async function AdminCatalog() {
  const user = await requireChatGPTUser("/admin/catalog");
  if (user.email.toLowerCase() !== adminEmail()) return <main dir="rtl">אין הרשאה</main>;
  return <CatalogEditor items={Object.values(await getCatalog())} />;
}
