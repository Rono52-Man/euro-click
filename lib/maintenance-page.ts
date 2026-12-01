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
  <link rel="icon" href="/favicon.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Heebo:wght@500;700;800;900&display=swap" rel="stylesheet" />
  <style>
    :root { color-scheme: light; }
    * { box-sizing: border-box; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; background: #fffaf6; color: #091c43; font-family: Heebo, Arial, sans-serif; }
    main { width: min(34rem, 100%); background: #fff; border: 1px solid rgba(7,29,76,.12); border-radius: 28px; box-shadow: 0 12px 35px rgba(6,30,78,.13); padding: 36px 28px; text-align: center; }
    .brand { display: flex; gap: 12px; align-items: center; justify-content: center; color: #071d4c; text-decoration: none; }
    .brand strong { display: block; font-size: 28px; line-height: .9; font-weight: 900; }
    .brand small { font-size: 9px; letter-spacing: 4px; font-weight: 700; }
    .mark { position: relative; width: 40px; height: 38px; display: block; transform: rotate(-10deg); }
    .mark i { position: absolute; width: 29px; height: 10px; border-radius: 2px; right: 1px; transform: skew(-22deg); }
    .mark i:nth-child(1) { top: 4px; background: #ffc6a3; }
    .mark i:nth-child(2) { top: 13px; background: #ff9e6f; right: 5px; }
    .mark i:nth-child(3) { top: 22px; background: #0752a7; right: 9px; }
    h1 { margin: 28px 0 8px; font-size: clamp(32px, 6vw, 46px); line-height: 1.1; }
    p { margin: 0; font-size: 18px; line-height: 1.6; }
    .actions { display: grid; gap: 14px; margin-top: 28px; }
    .preview { display: inline-block; background: #084da8; color: #fff; text-decoration: none; font-weight: 800; border-radius: 999px; padding: 12px 22px; }
    .admin { color: #5d7280; font-size: 14px; font-weight: 700; text-decoration: none; }
    .admin:hover { color: #084da8; }
  </style>
</head>
<body>
  <main>
    <p class="brand">
      <span class="mark" aria-hidden="true"><i></i><i></i><i></i></span>
      <span><strong>Euro Click</strong><small>PORTUGAL</small></span>
    </p>
    <h1>האתר בבנייה</h1>
    <p>האתר של יורו קליק נמצא כרגע בבנייה וייפתח בקרוב.</p>
    <div class="actions">
      <a class="preview" href="/preview-login">כניסה לתצוגה מקדימה</a>
      <a class="admin" href="/admin/login">כניסת מנהל</a>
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
