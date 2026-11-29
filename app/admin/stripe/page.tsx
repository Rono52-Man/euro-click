import { adminEmail } from "../../../lib/admin-config";
import { env } from "cloudflare:workers";
import { requireChatGPTUser } from "../../chatgpt-auth";
import { checkStripeAccess, stripeMode, webhookConfigured } from "../../../lib/stripe-checkout";
import "./stripe.css";

export const dynamic = "force-dynamic";

export default async function StripeSettings() {
  const user = await requireChatGPTUser("/admin/stripe");
  if (user.email.toLowerCase() !== adminEmail()) {
    return <main dir="rtl">אין הרשאה</main>;
  }

  const key = env.STRIPE_SECRET_KEY?.trim() ?? "";
  const keyMode = /^(sk|rk)_test_/.test(key) ? "מפתח לסביבת בדיקות"
    : /^(sk|rk)_live_/.test(key) ? "מפתח לסליקה חיה"
    : key ? "פורמט מפתח לא מזוהה" : "חסר";
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET?.trim() ?? "";

  const mode = stripeMode();
  const accessible = await checkStripeAccess();

  return <main className="stripe-settings" dir="rtl">
    <h1>חיבור Stripe</h1>
    <p>חשבון Stripe הפורטוגלי · מטבע הזמנות EUR</p>
    <section aria-labelledby="stripe-status">
      <h2 id="stripe-status">מצב ההגדרה</h2>
      <dl>
        <div><dt>סליקה באתר</dt><dd>{accessible ? mode === "test" ? "בדיקות לחשבון המנהל" : webhookConfigured() ? "סליקה חיה מוגדרת" : "ממתינה ל־Webhook" : "נדרשת בדיקת מפתח"}</dd></div>
        <div><dt>גישה ל־Stripe Checkout</dt><dd>{accessible ? "אומתה מול Stripe" : "לא אומתה"}</dd></div>
        <div><dt>מפתח API</dt><dd>{keyMode}</dd></div>
        <div><dt>מפתח חתימת Webhook</dt><dd>{webhookSecret.startsWith("whsec_") ? "הוגדר" : webhookSecret ? "פורמט מפתח לא מזוהה" : "חסר"}</dd></div>
      </dl>
    </section>
    <section aria-labelledby="stripe-setup">
      <h2 id="stripe-setup">הגדרת החשבון</h2>
      <ol>
        <li>פתחו את <a href="https://dashboard.stripe.com/" target="_blank" rel="noreferrer">Stripe Dashboard</a> ובחרו סביבת בדיקות בחשבון הפורטוגלי.</li>
        <li>הזינו את מפתח השרת במשתנה הסודי <code dir="ltr">STRIPE_SECRET_KEY</code> בהגדרות האתר.</li>
        <li>הגדירו ב־Stripe את הכתובת <code dir="ltr">https://euro-click.oved.chatgpt.site/api/stripe/webhook</code> לאירועים <code dir="ltr">checkout.session.completed</code> ו־<code dir="ltr">checkout.session.async_payment_succeeded</code>. שמרו את מפתח החתימה במשתנה הסודי <code dir="ltr">STRIPE_WEBHOOK_SECRET</code> ופרסו מחדש.</li>
      </ol>
    </section>
  </main>;
}
