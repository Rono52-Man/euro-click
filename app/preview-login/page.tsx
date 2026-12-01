import { env } from "cloudflare:workers";
import type { Metadata } from "next";
import { previewLoginAvailable } from "../../lib/site-settings";
import "./preview.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "כניסה לתצוגה מקדימה | יורו קליק",
  robots: { index: false, follow: false },
};

export default async function PreviewLogin({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const query = await searchParams;
  const available = await previewLoginAvailable(env.DB, env.PREVIEW_PASSWORD, env.ADMIN_SESSION_SECRET);
  const invalid = query.error === "invalid";
  const unavailable = !available || query.error === "unconfigured";
  return (
    <main className="preview-login" dir="rtl" lang="he">
      <div className="preview-card">
        <p className="preview-brand">Euro Click</p>
        <h1>כניסה לתצוגה מקדימה</h1>
        {unavailable ? (
          <p className="preview-error">תצוגה מקדימה אינה זמינה כרגע. פנו למנהל האתר.</p>
        ) : (
          <form method="post" action="/api/preview/session">
            <p>הזינו את סיסמת הצפייה. הכניסה מיועדת לצפייה בלבד ואינה פותחת את ניהול האתר.</p>
            <label>
              סיסמת צפייה
              <input name="password" type="password" autoComplete="current-password" required />
            </label>
            {invalid ? <p className="preview-error">סיסמת הצפייה שגויה.</p> : null}
            <button type="submit">כניסה</button>
          </form>
        )}
      </div>
    </main>
  );
}
