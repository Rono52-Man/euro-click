"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
type O = {
  id: number;
  orderNumber: string;
  customerName: string;
  phone: string;
  email: string;
  routeType: string;
  itemsJson: string;
  total: number | null;
  currency: string;
  status: string;
  paymentStatus: string;
  sourceJson: string;
  notes: string;
  createdAt: string;
};
const paymentLabel = (status: string) => ({ paid: "שולם", test_paid: "תשלום בדיקה אושר", test_pending: "בדיקה ממתינה לתשלום", pending: "ממתינה לתשלום" } as Record<string, string>)[status] ?? "טרם שולם";
const labels: any = {
  new: "חדשה",
  contacted: "נוצר קשר",
  documents: "ממתינים למסמכים",
  processing: "בטיפול",
  completed: "הושלמה",
  cancelled: "בוטלה",
};
export default function AdminClient({
  name,
  children,
}: {
  name: string;
  children?: ReactNode;
}) {
  const [orders, setOrders] = useState<O[]>([]),
    [q, setQ] = useState(""),
    [filter, setFilter] = useState("all"),
    [active, setActive] = useState<O | null>(null),
    [loading, setLoading] = useState(true);
  const load = () =>
    fetch("/api/orders")
      .then((r) => r.json<{ orders?: O[] }>())
      .then((d: { orders?: O[] }) => {
        setOrders(d.orders || []);
        setLoading(false);
      });
  useEffect(() => { void load(); }, []);
  const shown = useMemo(
    () =>
      orders.filter(
        (o) =>
          (filter === "all" || o.status === filter) &&
          `${o.customerName} ${o.phone} ${o.email} ${o.orderNumber} ${o.itemsJson} ${o.sourceJson}`.toLowerCase().includes(q.toLowerCase()),
      ),
    [orders, q, filter],
  );
  async function save(o: O, status: string, notes: string) {
    await fetch("/api/orders", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: o.id, status, notes }),
    });
    setActive(null);
    load();
  }
  return (
    <>
      <main>
        <header>
          <div>
            <small>שלום, {name}</small>
            <h1>ניהול הזמנות</h1>
          </div>
          <span>
            {new Date().toLocaleDateString("he-IL", { dateStyle: "full" })}
          </span>
        </header>
        {children}
        <section className="stats">
          <article>
            <i>סה״כ הזמנות</i>
            <b>{orders.length}</b>
          </article>
          <article>
            <i>חדשות</i>
            <b>{orders.filter((o) => o.status === "new").length}</b>
          </article>
          <article>
            <i>בטיפול</i>
            <b>
              {
                orders.filter((o) =>
                  ["contacted", "documents", "processing"].includes(o.status),
                ).length
              }
            </b>
          </article>
          <article><i>מחזור הזמנות</i><b>€{orders.reduce((sum,o)=>sum+(o.total||0),0).toLocaleString("he-IL")}</b></article>
        </section>
        <section className="orders">
          <div className="tools">
            <input
              placeholder="חיפוש לפי שם, טלפון או מספר הזמנה"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">כל הסטטוסים</option>
              {Object.entries(labels).map(([k, v]) => (
                <option key={k} value={k}>
                  {v as string}
                </option>
              ))}
            </select>
          </div>
          {loading ? (
            <p>טוען הזמנות…</p>
          ) : (
            <div className="table">
              <div className="thead">
                <span>הזמנה</span>
                <span>לקוח</span>
                <span>מסלול</span>
                <span>תאריך</span>
                <span>סכום</span>
                <span>תשלום</span>
                <span>סטטוס</span>
              </div>
              {shown.map((o) => (
                <button className="row" key={o.id} onClick={() => setActive(o)}>
                  <span>
                    <b>{o.orderNumber}</b>
                  </span>
                  <span>
                    <b>{o.customerName}</b>
                    <small>{o.phone}</small>
                  </span>
                  <span>
                    {o.routeType === "full" ? "טיפול מלא" : o.routeType === "lead" ? "פניית ייעוץ" : "שירותים בודדים"}
                  </span>
                  <span>
                    {new Date(o.createdAt + "Z").toLocaleDateString("he-IL")}
                  </span>
                  <span>
                    {o.total ? "€" + o.total.toLocaleString("he-IL") : "לאחר בדיקה"}
                  </span>
                  <span><em className={"pay "+o.paymentStatus}>{paymentLabel(o.paymentStatus)}</em></span>
                  <span>
                    <em className={"s " + o.status}>{labels[o.status]}</em>
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </main>
      {active && (
        <div className="modal" onClick={() => setActive(null)}>
          <Order order={active} save={save} />
        </div>
      )}
    </>
  );
}
function Order({
  order,
  save,
}: {
  order: O;
  save: (o: O, s: string, n: string) => void;
}) {
  const [status, setStatus] = useState(order.status),
    [notes, setNotes] = useState(order.notes);
  const items = JSON.parse(order.itemsJson || "[]");
  return (
    <section className="detail" onClick={(e) => e.stopPropagation()}>
      <button className="x" onClick={() => history.back()}>
        ×
      </button>
      <small>{order.orderNumber}</small>
      <h2>{order.customerName}</h2>
      <div className="contact">
        <a href={"tel:" + order.phone}>{order.phone}</a>
        <a href={"mailto:" + order.email}>{order.email || "ללא דוא״ל"}</a>
      </div>
      <h3>השירותים שהוזמנו</h3>
      <ul>{items.map((x:any,i:number)=><li key={i}>{typeof x==="string"?x:x.name}</li>)}</ul>
      <div className="order-meta"><span><small>תשלום</small><b>{paymentLabel(order.paymentStatus)}</b></span><span><small>מקור</small><b>{(()=>{try{const s=JSON.parse(order.sourceJson||"{}");return s.utm_source||s.referrer||"ישיר"}catch{return "ישיר"}})()}</b></span></div>
      <label>
        סטטוס
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          {Object.entries(labels).map(([k, v]) => (
            <option key={k} value={k}>
              {v as string}
            </option>
          ))}
        </select>
      </label>
      <label>
        הערות פנימיות
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="תיעוד שיחות, מסמכים חסרים…"
        />
      </label>
      <button className="save" onClick={() => save(order, status, notes)}>
        שמירת עדכון
      </button>
    </section>
  );
}
