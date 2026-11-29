"use client";
import { useState, type FormEvent } from "react";
import type { Setting } from "../../../lib/catalog-settings";

function ProductRow({ item, hasVariants }: { item: Setting; hasVariants: boolean }) {
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const value = String(fields.get("price") ?? "");
    setSaving(true);
    setStatus("");
    try {
      const response = await fetch("/api/admin/catalog", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, price: hasVariants ? item.price : value === "" ? null : Number(value), active: fields.has("active") }),
      });
      setStatus(response.ok ? "נשמר" : "השינוי לא נשמר");
    } catch {
      setStatus("השינוי לא נשמר");
    } finally {
      setSaving(false);
    }
  }

  return <form className="catalog-editor-row" onSubmit={save} onChange={() => setStatus("")}>
    <strong>{item.title}</strong>
    {hasVariants ? <small>המחיר נקבע לפי הדגם או המסלול</small> : <label>מחיר באירו<input name="price" type="number" min="1" max="100000" step="1" required={item.price !== null && !item.id.startsWith("translation-")} defaultValue={item.price ?? ""} placeholder="טרם נקבע" /></label>}
    <label className="catalog-active"><input name="active" type="checkbox" defaultChecked={item.active} /> זמין להזמנה</label>
    <div><button disabled={saving}>{saving ? "שומר…" : "שמירה"}</button><small role="status">{status}</small></div>
  </form>;
}

export default function CatalogEditor({ items }: { items: Setting[] }) {
  return <main dir="rtl" className="catalog-editor">
    <h1>מוצרים ומחירים</h1>
    {items.map(item => <ProductRow key={item.id} item={item} hasVariants={items.some(variant => variant.id.startsWith(item.id + ":"))} />)}
  </main>;
}
