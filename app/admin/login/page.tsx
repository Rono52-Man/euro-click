import { adminSecrets, currentAdmin } from "../../../lib/admin-auth";
import { safeAdminNext } from "../../../lib/admin-session";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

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
    <main className="admin-login">
      <form method="post" action="/api/admin/session">
        <p>Euro Click</p>
        <h1>כניסה לניהול</h1>
        {ready ? (
          <>
            <label>
              דוא״ל
              <input name="email" type="email" autoComplete="username" required />
            </label>
            <label>
              סיסמה
              <input name="password" type="password" autoComplete="current-password" required />
            </label>
            <input type="hidden" name="next" value={next} />
            {invalid ? <p className="admin-login-error">הדוא״ל או הסיסמה שגויים.</p> : null}
            <button type="submit">כניסה</button>
          </>
        ) : (
          <p className="admin-login-error">הניהול אינו זמין עד להגדרת פרטי הכניסה בשרת.</p>
        )}
      </form>
    </main>
  );
}
