import { authScreenCss } from "./auth-screen-css.ts";
import type { GateDecision } from "./maintenance-gate";

export function underConstructionResponse(request: Request): Response {
  const headers = new Headers({
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "Retry-After": "86400",
    "X-Robots-Tag": "noindex, nofollow",
    "X-Content-Type-Options": "nosniff",
  });
  if (request.method === "HEAD") return new Response(null, { status: 503, headers });
  return new Response(constructionHtml(), { status: 503, headers });
}

export function constructionHtml(): string {
  return `<!doctype html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>האתר בבנייה | יורו קליק</title>
  <meta name="robots" content="noindex, nofollow" />
  <meta name="color-scheme" content="light" />
  <link rel="icon" href="/favicon.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
  <style>${authScreenCss}</style>
</head>
<body>
  <main class="ec-auth" dir="rtl" lang="he">
    <div class="ec-auth-wrap">
      <section class="ec-auth-card">
        <div class="ec-auth-accent" aria-hidden="true"></div>
        <div class="ec-auth-body">
          <div class="ec-brand">
            <span class="ec-mark" aria-hidden="true"><i></i><i></i><i></i></span>
            <span><strong>יורו קליק</strong><small>EURO CLICK</small></span>
          </div>
          <p class="ec-kicker">בבנייה</p>
          <h1>האתר בבנייה</h1>
          <p class="ec-lede">האתר של יורו קליק נמצא כרגע בבנייה וייפתח בקרוב.</p>
          <p class="ec-lede">אנחנו מכינים את האתר לקראת ההשקה. תודה על הסבלנות.</p>
          <div class="ec-actions">
            <a class="ec-button" href="/preview-login">כניסה לתצוגה מקדימה</a>
            <a class="ec-quiet" href="/admin/login">כניסת מנהל</a>
          </div>
        </div>
      </section>
    </div>
  </main>
</body>
</html>`;
}

export async function withMaintenanceBanner(response: Response, kind: NonNullable<GateDecision["banner"]>): Promise<Response> {
  const type = response.headers.get("content-type") ?? "";
  if (!type.toLowerCase().includes("text/html")) return response;
  if (response.status >= 300 && response.status < 400) return response;
  const html = await response.text();
  if (html.includes("ec-site-banner")) return htmlResponse(html, response);
  const next = /<\/body>/i.test(html)
    ? html.replace(/<\/body>/i, `${bannerSnippet(kind)}</body>`)
    : `${html}${bannerSnippet(kind)}`;
  return htmlResponse(next, response);
}

function htmlResponse(html: string, response: Response): Response {
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("content-encoding");
  headers.set("Cache-Control", "no-store");
  return new Response(html, { status: response.status, statusText: response.statusText, headers });
}

function bannerSnippet(kind: NonNullable<GateDecision["banner"]>): string {
  const message = kind === "admin"
    ? "מצב בבנייה פעיל (מוצג למנהלים בלבד)"
    : "מצב תצוגה מקדימה — האתר עדיין בבנייה";
  const href = kind === "admin" ? "/admin" : "/preview-logout";
  const label = kind === "admin" ? "ניהול האתר" : "התנתקות";
  const tone = kind === "admin" ? "ec-site-banner-admin" : "ec-site-banner-preview";
  const config = JSON.stringify({ message, href, label, tone }).replaceAll("<", "\\u003c");
  return `<style>
.ec-site-banner{position:fixed;top:0;left:0;right:0;z-index:2147483000;display:flex;justify-content:center;align-items:center;gap:14px;flex-wrap:wrap;padding:10px 16px;font-family:Heebo,Arial,sans-serif;font-size:14px;font-weight:700;line-height:1.4;text-align:center}
.ec-site-banner-admin{background:#071d4c;color:#fff}
.ec-site-banner-admin a{color:#ffd5be}
.ec-site-banner-preview{background:#ffd5be;color:#071d4c}
.ec-site-banner-preview a{color:#084da8}
.ec-site-banner a{font-weight:800}
body:has(.ec-site-banner){padding-top:48px}
</style>
<noscript><div class="ec-site-banner ${tone}" dir="rtl" lang="he" role="status"><span>${escapeHtml(message)}</span><a href="${escapeHtml(href)}">${escapeHtml(label)}</a></div></noscript>
<script>(function(){var config=${config};function mount(){if(document.querySelector(".ec-site-banner"))return;var bar=document.createElement("div");bar.className="ec-site-banner "+config.tone;bar.dir="rtl";bar.lang="he";bar.setAttribute("role","status");var text=document.createElement("span");text.textContent=config.message;var link=document.createElement("a");link.href=config.href;link.textContent=config.label;bar.append(text,link);document.body.prepend(bar);}if(document.readyState==="complete")mount();else window.addEventListener("load",mount);})();</script>`;
}

function escapeHtml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}
