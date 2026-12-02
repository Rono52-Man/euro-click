import { adminSecrets, currentAdmin } from "../../../lib/admin-auth";
import { safeAdminNext } from "../../../lib/admin-session";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthScreen } from "../../auth-screen";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "כניסה לניהול | יורו קליק",
  robots: { index: false, follow: false },
};

export default async function AdminLogin({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  if (await currentAdmin()) redirect("/admin");
  const query = await searchParams;
  const ready = adminSecrets() !== null;
  const next = safeAdminNext(query.next);
  const invalid = query.error === "invalid";
  return (
    <AuthScreen
      kicker="פאנל ניהול"
      title="כניסה לניהול"
      footer={<a href="/preview-login">לתצוגה מקדימה</a>}
    >
      {ready ? (
        <form method="post" action="/api/admin/session">
          <label>
            דוא״ל
            <input name="email" type="email" dir="ltr" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
          </label>
          <label>
            סיסמה
            <input name="password" type="password" dir="ltr" autoComplete="current-password" required />
          </label>
          <input type="hidden" name="next" value={next} />
          {invalid ? <p className="ec-alert" role="alert">הדוא״ל או הסיסמה שגויים.</p> : null}
          <button className="ec-button" type="submit">כניסה לפאנל הניהול</button>
        </form>
      ) : (
        <p className="ec-alert" role="alert">הניהול אינו זמין עד להגדרת פרטי הכניסה בשרת.</p>
      )}
    </AuthScreen>
  );
}
