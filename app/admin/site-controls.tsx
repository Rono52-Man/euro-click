import type { AdminDirectory } from "../../lib/admin-users";
import type { SiteModeStatus } from "../../lib/site-settings";

const siteNotices: Record<string, { text: string; tone: "ok" | "warn" }> = {
  maintenance: { text: "מצב האתר עודכן.", tone: "ok" },
  password: { text: "סיסמת הצפייה נשמרה.", tone: "ok" },
  "password-invalid": { text: "סיסמת הצפייה צריכה להכיל בין 8 ל־200 תווים.", tone: "warn" },
  error: { text: "לא הצלחנו לעדכן את הגדרות האתר.", tone: "warn" },
};

const adminNotices: Record<string, { text: string; tone: "ok" | "warn" }> = {
  added: { text: "המנהל נוסף ויכול להיכנס עם הדוא״ל והסיסמה שנשמרו.", tone: "ok" },
  updated: { text: "סיסמת המנהל עודכנה.", tone: "ok" },
  removed: { text: "המנהל הוסר ואינו יכול להיכנס.", tone: "ok" },
  exists: { text: "כבר קיים מנהל עם הדוא״ל הזה. אפשר לעדכן לו סיסמה מהרשימה.", tone: "warn" },
  invalid: { text: "בדקו את השם, הדוא״ל והסיסמה. הסיסמה צריכה להכיל בין 8 ל־200 תווים.", tone: "warn" },
  protected: { text: "לא ניתן לשנות או להסיר את המנהל הראשי שמוגדר בשרת.", tone: "warn" },
  missing: { text: "המנהל לא נמצא.", tone: "warn" },
  error: { text: "לא הצלחנו לעדכן את רשימת המנהלים.", tone: "warn" },
};

export default function SiteControls({
  mode,
  directory,
  currentEmail,
  site,
  admins,
}: {
  mode: SiteModeStatus;
  directory: AdminDirectory;
  currentEmail: string;
  site?: string;
  admins?: string;
}) {
  const siteNotice = site ? siteNotices[site] : undefined;
  const adminNotice = admins ? adminNotices[admins] : undefined;
  const previewLabel = mode.previewStored
    ? mode.previewFromEnv
      ? "סיסמת צפייה מוגדרת. הסיסמה שנשמרה כאן גוברת על הסיסמה שבהגדרות השרת."
      : "סיסמת צפייה מוגדרת."
    : mode.previewFromEnv
      ? "סיסמת צפייה מוגדרת בהגדרות השרת."
      : "סיסמת צפייה עדיין לא הוגדרה. בלי סיסמה אי אפשר להיכנס לתצוגה המקדימה.";
  return (
    <>
      <section className="site-mode" id="site-mode">
        <h2>מצב האתר (בבנייה / פתוח לציבור)</h2>
        {siteNotice ? <p className={siteNotice.tone === "warn" ? "site-note warn" : "site-note"} role="status">{siteNotice.text}</p> : null}
        {mode.settingsError ? <p className="site-note warn">לא הצלחנו לקרוא את הגדרות האתר. עד שזה יסתדר, האתר נשאר בבנייה.</p> : null}
        <p className={mode.maintenance ? "site-status is-closed" : "site-status is-open"}>
          {mode.maintenance ? "בבנייה — סגור לציבור" : "פתוח לציבור"}
        </p>
        <p>{mode.maintenance ? "גולשים רואים עמוד בבנייה. מנהלים ומי שנכנסו עם סיסמת צפייה רואים את האתר." : "האתר פתוח לכל הגולשים."}</p>
        <form method="post" action="/api/admin/site">
          <input type="hidden" name="intent" value="maintenance" />
          <input type="hidden" name="enabled" value={mode.maintenance ? "0" : "1"} />
          <button type="submit">{mode.maintenance ? "פתיחת האתר לציבור" : "העברה למצב בבנייה"}</button>
        </form>
        <h3>סיסמת צפייה לאורחים</h3>
        <p>{previewLabel}</p>
        <p>קישור לשיתוף: <a dir="ltr" href="https://euroclick.co.il/preview-login">https://euroclick.co.il/preview-login</a></p>
        <form method="post" action="/api/admin/site">
          <input type="hidden" name="intent" value="preview-password" />
          <label>
            סיסמת צפייה חדשה
            <input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={200} required />
          </label>
          <button type="submit">שמירת סיסמת צפייה</button>
        </form>
      </section>
      <section className="admin-directory" id="admins">
        <h2>ניהול מנהלים (גישה לפאנל)</h2>
        {adminNotice ? <p className={adminNotice.tone === "warn" ? "admin-note warn" : "admin-note"} role="status">{adminNotice.text}</p> : null}
        {directory.error ? <p className="admin-note warn">לא הצלחנו לקרוא את רשימת המנהלים הנוספים. המנהל הראשי נשאר פעיל.</p> : null}
        <p>המנהל הראשי מוגדר בשרת ונשאר פעיל תמיד. מנהלים שנוספים כאן נכנסים לאותו פאנל. סיסמת הצפייה לאורחים נפרדת ואינה נותנת גישה לניהול.</p>
        <ul>
          {directory.admins.map((admin) => (
            <li key={admin.email}>
              <div className="who">
                <strong>{admin.name}</strong>
                <span dir="ltr">{admin.email}</span>
              </div>
              <small>
                {admin.role === "primary" ? "מנהל ראשי · מוגדר בשרת" : `מנהל נוסף${admin.createdLabel ? ` · נוסף ב־${admin.createdLabel}` : ""}`}
                {admin.email === currentEmail ? " · מחוברים" : ""}
              </small>
              {admin.role === "member" ? (
                <>
                  <form method="post" action="/api/admin/admins">
                    <input type="hidden" name="intent" value="password" />
                    <input type="hidden" name="email" value={admin.email} />
                    <label>
                      סיסמה חדשה
                      <input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={200} required />
                    </label>
                    <button type="submit">עדכון סיסמה</button>
                  </form>
                  <form method="post" action="/api/admin/admins">
                    <input type="hidden" name="intent" value="remove" />
                    <input type="hidden" name="email" value={admin.email} />
                    <button className="danger" type="submit">הסרה</button>
                  </form>
                </>
              ) : null}
            </li>
          ))}
        </ul>
        <form method="post" action="/api/admin/admins">
          <input type="hidden" name="intent" value="add" />
          <label>
            שם
            <input name="name" required maxLength={80} />
          </label>
          <label>
            דוא״ל
            <input name="email" type="email" dir="ltr" autoComplete="off" spellCheck={false} required />
          </label>
          <label>
            סיסמה
            <input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={200} required />
          </label>
          <button type="submit">הוספת מנהל</button>
        </form>
      </section>
    </>
  );
}
