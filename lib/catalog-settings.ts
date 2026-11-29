import { env } from "cloudflare:workers";
import { serviceCatalog, variantLabels } from "./service-catalog";
import { extras } from "../public/service-extras.mjs";

export type Setting = { id: string; title: string; price: number | null; active: boolean };
const defaults: Setting[] = [
  { id: "premium", title: "רישום נישואין בפורטוגל — מסלול פרימיום", price: 299, active: true },
  ...Object.entries(serviceCatalog).flatMap(([id, product]) => [
    { id, title: product.title, price: product.price, active: true },
    ...("variants" in product ? Object.entries(product.variants).map(([variant, price]) => ({
      id: id + ":" + variant,
      title: product.title + " — " + variantLabels[id as keyof typeof variantLabels][variant as never],
      price, active: true,
    })) : []),
  ]),
  ...(["translation-en", "translation-pt"] as const).map(id => ({ id, ...extras[id], active: true })),
];
const prepare = () => {
  if (!env.DB) throw new Error("Missing DB");
  return env.DB;
};
async function database() {
  const db = prepare();
  await db.prepare("CREATE TABLE IF NOT EXISTS catalog_settings (id TEXT PRIMARY KEY, price INTEGER, active INTEGER NOT NULL)").run();
  return db;
}
export async function getCatalog() {
  const db = await database();
  const { results } = await db.prepare("SELECT id, price, active FROM catalog_settings").all<{id:string;price:number|null;active:number}>();
  const records = new Map(results.map(row => [row.id, row]));
  return Object.fromEntries(defaults.map(item => {
    const row = records.get(item.id);
    return [item.id, row ? { ...item, price: row.price, active: Boolean(row.active) } : item];
  }));
}
export async function saveCatalog(id: unknown, price: unknown, active: unknown) {
  const item = defaults.find(item => item.id === id);
  if (!item || typeof active !== "boolean" ||
      (price === null ? item.price !== null : typeof price !== "number" || !Number.isSafeInteger(price) || price < 1 || price > 100000)) return false;
  const db = await database();
  await db.prepare("INSERT INTO catalog_settings (id, price, active) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET price=excluded.price, active=excluded.active")
    .bind(item.id, price, Number(active)).run();
  return true;
}
