import { env } from "cloudflare:workers";
import type { Metadata } from "next";
import { previewLoginAvailable } from "../../lib/site-settings";
import { AuthScreen } from "../auth-screen";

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
    <AuthScreen
      kicker="תצוגה מקדימה"
      title="כניסה לתצוגה מקדימה"
      lede={unavailable ? undefined : <p className="ec-lede">הזינו את סיסמת הצפייה. הכניסה מיועדת לצפייה בלבד ואינה פותחת את ניהול האתר.</p>}
      footer={<a href="/admin/login">כניסת מנהל</a>}
    >
      {unavailable ? (
        <p className="ec-alert" role="status">תצוגה מקדימה אינה זמינה כרגע. פנו למנהל האתר.</p>
      ) : (
        <form method="post" action="/api/preview/session">
          <label>
            סיסמת צפייה
            <input name="password" type="password" dir="ltr" autoComplete="current-password" required />
          </label>
          {invalid ? <p className="ec-alert" role="alert">סיסמת הצפייה שגויה.</p> : null}
          <button className="ec-button" type="submit">כניסה לתצוגה המקדימה</button>
        </form>
      )}
    </AuthScreen>
  );
}
