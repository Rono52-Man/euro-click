import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { addAdminUser, authenticateAdminUser, listAdminDirectory, removeAdminUser, sessionIsActiveAdmin, updateAdminPassword } from "./admin-users.ts";
import { issueAdminSession, readSession } from "./admin-session.ts";
import { decideRequest, gateDecision, isAppPath, isMaintenanceExempt, staticAssetResponse, withStaticContentType } from "./maintenance-gate.ts";
import { constructionHtml, underConstructionResponse, withMaintenanceBanner } from "./maintenance-page.ts";
import { issuePreviewSession, previewSessionCookie, readPreviewSession } from "./preview-session.ts";
import { checkPreviewPassword, maintenanceEnabled, maintenanceModeFromStored, setMaintenanceMode, setPreviewPassword } from "./site-settings.ts";

const primary = "admin@euroclick.co.il";
const secret = "session-secret-value";
const secrets = { email: primary, password: "correct horse battery", sessionSecret: secret };

test("maintenance stays on until the setting is explicitly off", () => {
  assert.equal(maintenanceModeFromStored(null), true);
  assert.equal(maintenanceModeFromStored(undefined), true);
  assert.equal(maintenanceModeFromStored("1"), true);
  assert.equal(maintenanceModeFromStored("0"), false);
});

test("settings and admin tables are created lazily and default to under construction", async () => {
  assert.equal(await maintenanceEnabled(undefined), true);
  const db = memoryDb();
  assert.equal(await maintenanceEnabled(db), true);
  await setMaintenanceMode(db, false);
  assert.equal(await maintenanceEnabled(db), false);
  await setMaintenanceMode(db, true);
  assert.equal(await maintenanceEnabled(db), true);
  assert.equal(await maintenanceEnabled(explodingDb()), true);
});

test("guest preview password is checked against D1 before the env fallback", async () => {
  const db = memoryDb();
  assert.equal(await checkPreviewPassword(db, "", "anything"), "unconfigured");
  assert.equal(await checkPreviewPassword(db, "from-env-pass", "from-env-pass"), "ok");
  assert.equal(await checkPreviewPassword(db, "from-env-pass", "wrong-password"), "invalid");
  await setPreviewPassword(db, "from-admin-1");
  assert.equal(await checkPreviewPassword(db, "from-env-pass", "from-env-pass"), "invalid");
  assert.equal(await checkPreviewPassword(db, "from-env-pass", "from-admin-1"), "ok");
  assert.equal(await checkPreviewPassword(explodingDb(), "from-env-pass", "from-env-pass"), "unconfigured");
});

test("additional admins can sign in, and the primary env admin cannot be removed", async () => {
  const db = memoryDb();
  assert.equal(await sessionIsActiveAdmin(db, primary, primary), true);
  assert.equal(await sessionIsActiveAdmin(explodingDb(), primary, primary), true);
  assert.equal(await sessionIsActiveAdmin(explodingDb(), "amit@euroclick.co.il", primary), false);
  assert.equal(await addAdminUser(db, { name: "עמית", email: "Amit@EuroClick.co.il", password: "short" }, primary), "invalid");
  assert.equal(await addAdminUser(db, { name: "ראשי", email: primary, password: "another-password" }, primary), "protected");
  assert.equal(await addAdminUser(db, { name: "עמית", email: "Amit@EuroClick.co.il", password: "member-password" }, primary), "ok");
  assert.equal(await addAdminUser(db, { name: "עמית", email: "amit@euroclick.co.il", password: "member-password" }, primary), "exists");
  assert.equal(await authenticateAdminUser(db, "amit@euroclick.co.il", "wrong-password"), null);
  assert.deepEqual(await authenticateAdminUser(db, "Amit@EuroClick.co.il", "member-password"), { email: "amit@euroclick.co.il" });
  assert.equal(await updateAdminPassword(db, primary, "member-password", primary), "protected");
  assert.equal(await updateAdminPassword(db, "amit@euroclick.co.il", "updated-password", primary), "ok");
  assert.equal(await authenticateAdminUser(db, "amit@euroclick.co.il", "member-password"), null);
  assert.deepEqual(await authenticateAdminUser(db, "amit@euroclick.co.il", "updated-password"), { email: "amit@euroclick.co.il" });
  const directory = await listAdminDirectory(db, primary);
  assert.equal(directory.error, false);
  assert.deepEqual(directory.admins.map((admin) => admin.email), [primary, "amit@euroclick.co.il"]);
  assert.equal(JSON.stringify(directory).includes("password_hash"), false);
  assert.equal(directory.admins[1]?.name, "עמית");
  assert.equal(await removeAdminUser(db, primary, primary), "protected");
  assert.equal(await removeAdminUser(db, "amit@euroclick.co.il", primary), "ok");
  assert.equal(await sessionIsActiveAdmin(db, "amit@euroclick.co.il", primary), false);
  assert.equal(await authenticateAdminUser(db, "amit@euroclick.co.il", "updated-password"), null);
});

test("the maintenance gate closes public pages and leaves auth, assets, and webhooks open", async () => {
  for (const path of ["/admin/login", "/admin/logout", "/api/admin/session", "/preview-login", "/preview-logout", "/api/preview/session", "/favicon.ico", "/assets/euro-hero.webp", "/_next/static/chunk.js", "/_next/static/css/index.DhgweiT9.css", "/_next/static/chunks/index-Bha4Da9j.js", "/_next/static/media/heebo.woff2", "/build/client/app.css", "/fonts/heebo.woff2", "/styles.css", "/app.js", "/api/stripe/webhook"]) {
    assert.equal(isMaintenanceExempt(path), true, path);
  }
  for (const path of ["/", "/index.html", "/admin", "/api/orders", "/api/admin/site", "/api/admin/admins", "/portugal"]) {
    assert.equal(isMaintenanceExempt(path), false, path);
  }
  assert.deepEqual(gateDecision({ pathname: "/", maintenance: false, admin: false, preview: false }), { block: false, banner: null });
  assert.deepEqual(gateDecision({ pathname: "/", maintenance: true, admin: false, preview: false }), { block: true, banner: null });
  assert.deepEqual(gateDecision({ pathname: "/admin/login", maintenance: true, admin: false, preview: false }), { block: false, banner: null });
  assert.deepEqual(gateDecision({ pathname: "/", maintenance: true, admin: true, preview: true }), { block: false, banner: "admin" });
  assert.deepEqual(gateDecision({ pathname: "/services", maintenance: true, admin: false, preview: true }), { block: false, banner: "preview" });
  assert.deepEqual(gateDecision({ pathname: "/styles.css", maintenance: true, admin: true, preview: false }), { block: false, banner: null });

  const open = await decideRequest(request("/"), accessEnv());
  assert.deepEqual(open, { block: true, banner: null });
  const adminToken = await issueAdminSession(primary, secret);
  const asAdmin = await decideRequest(request("/", `ec_admin=${adminToken}`), accessEnv());
  assert.deepEqual(asAdmin, { block: false, banner: "admin" });
  const previewToken = await issuePreviewSession(secret);
  const asPreview = await decideRequest(request("/", `ec_preview=${previewToken}`), accessEnv());
  assert.deepEqual(asPreview, { block: false, banner: "preview" });
  const previewAsAdmin = await decideRequest(request("/", `ec_admin=${previewToken}`), accessEnv());
  assert.deepEqual(previewAsAdmin, { block: true, banner: null });
  assert.equal(await readSession(previewToken, secrets), null);
  assert.equal(await readPreviewSession(adminToken, secret), null);

  const db = memoryDb();
  await addAdminUser(db, { name: "אלירן", email: "eliran@euroclick.co.il", password: "member-password" }, primary);
  const memberToken = await issueAdminSession("eliran@euroclick.co.il", secret);
  const asMember = await decideRequest(request("/admin", `ec_admin=${memberToken}`), accessEnv(db));
  assert.deepEqual(asMember, { block: false, banner: "admin" });
  assert.equal(await removeAdminUser(db, "eliran@euroclick.co.il", primary), "ok");
  const removed = await decideRequest(request("/", `ec_admin=${memberToken}`), accessEnv(db));
  assert.deepEqual(removed, { block: true, banner: null });
  const login = await decideRequest(request("/preview-login"), accessEnv(db));
  assert.equal(login.block, false);
  await setMaintenanceMode(db, false);
  const opened = await decideRequest(request("/"), accessEnv(db));
  assert.deepEqual(opened, { block: false, banner: null });

  const webhook = await decideRequest(request("/api/stripe/webhook", undefined, "POST"), accessEnv(explodingDb()));
  assert.deepEqual(webhook, { block: false, banner: null });
  const asset = await decideRequest(request("/assets/euro-hero.webp"), accessEnv(explodingDb()));
  assert.deepEqual(asset, { block: false, banner: null });
  for (const path of ["/_next/static/css/index.DhgweiT9.css", "/_next/static/chunks/index.js", "/build/client/app.css", "/fonts/heebo.woff2"]) {
    assert.deepEqual(await decideRequest(request(path), accessEnv(explodingDb())), { block: false, banner: null }, path);
    assert.equal(isAppPath(path), false, path);
  }
  assert.equal(isAppPath("/admin/login"), true);
  assert.equal(isAppPath("/admin"), true);
  assert.equal(isAppPath("/api/orders"), true);
  assert.equal(isAppPath("/preview-login"), true);
  assert.equal(isAppPath("/"), false);
  assert.equal(isAppPath("/styles.css"), false);
});

test("static assets keep a real content type and html fallbacks are not served as css", async () => {
  const css = withStaticContentType(new Response("body{}", { status: 200, headers: { "content-type": "text/plain" } }), "/_next/static/css/app.css");
  assert.equal(css.headers.get("content-type"), "text/css; charset=utf-8");
  assert.equal(await css.text(), "body{}");
  const script = withStaticContentType(new Response("export {}", { status: 200, headers: { "content-type": "application/octet-stream" } }), "/_next/static/chunks/app.js");
  assert.equal(script.headers.get("content-type"), "text/javascript; charset=utf-8");
  const font = withStaticContentType(new Response("font", { status: 200 }), "/_next/static/media/heebo.woff2");
  assert.equal(font.headers.get("content-type"), "font/woff2");
  const image = withStaticContentType(new Response("x", { status: 200, headers: { "content-type": "image/webp" } }), "/assets/euro-hero.webp");
  assert.equal(image.headers.get("content-type"), "image/webp");
  const missing = withStaticContentType(new Response("nope", { status: 404, headers: { "content-type": "text/plain" } }), "/missing.css");
  assert.equal(missing.headers.get("content-type"), "text/plain");
  const masquerade = staticAssetResponse(new Response("<html></html>", { status: 200, headers: { "content-type": "text/html; charset=utf-8" } }), "/_next/static/css/app.css");
  assert.equal(masquerade, null);
});

test("under construction response and preview cookie match the public contract", async () => {
  const response = underConstructionResponse(new Request("https://euroclick.co.il/"));
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("Retry-After"), "86400");
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(response.headers.get("X-Robots-Tag"), "noindex, nofollow");
  const html = await response.text();
  assert.equal(html, constructionHtml());
  assert.match(html, /<title>האתר בבנייה \| יורו קליק<\/title>/);
  assert.match(html, /name="robots" content="noindex, nofollow"/);
  assert.match(html, /האתר של יורו קליק נמצא כרגע בבנייה וייפתח בקרוב/);
  assert.match(html, /href="\/preview-login"/);
  assert.match(html, /כניסה לתצוגה מקדימה/);
  assert.match(html, /href="\/admin\/login"/);
  assert.match(html, /כניסת מנהל/);
  assert.match(html, /<style>/);
  assert.match(html, /class="ec-auth"/);
  assert.match(html, /class="ec-kicker">בבנייה/);
  assert.match(html, /font-family:Heebo/);
  assert.match(html, /אנחנו מכינים את האתר לקראת ההשקה/);
  assert.equal(html.includes("/_next/"), false);
  for (const phrase of ["ChatGPT", "LLM", "בינה מלאכותית", "€", "מחיר"]) assert.equal(html.includes(phrase), false, phrase);
  const head = underConstructionResponse(new Request("https://euroclick.co.il/", { method: "HEAD" }));
  assert.equal(head.status, 503);
  assert.equal(await head.text(), "");

  const preview = await withMaintenanceBanner(new Response("<html><body><p>שלום</p></body></html>", { headers: { "content-type": "text/html; charset=utf-8" } }), "preview");
  const previewHtml = await preview.text();
  assert.match(previewHtml, /מצב תצוגה מקדימה — האתר עדיין בבנייה/);
  assert.match(previewHtml, /התנתקות/);
  assert.match(previewHtml, /\/preview-logout/);
  assert.match(previewHtml, /שלום/);
  const admin = await withMaintenanceBanner(new Response("<html><body></body></html>", { headers: { "content-type": "text/html" } }), "admin");
  const adminHtml = await admin.text();
  assert.match(adminHtml, /מצב בבנייה פעיל \(מוצג למנהלים בלבד\)/);
  assert.match(adminHtml, /href="\/admin"/);
  assert.match(adminHtml, /ניהול האתר/);
  const css = await withMaintenanceBanner(new Response("body{}", { headers: { "content-type": "text/css" } }), "admin");
  assert.equal(await css.text(), "body{}");

  const cookie = previewSessionCookie(await issuePreviewSession(secret, 1_700_000_000_000), new URL("https://euroclick.co.il/api/preview/session"));
  assert.match(cookie, /^ec_preview=/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /SameSite=Lax/);
  assert.match(cookie, /Path=\//);
  assert.match(cookie, /Max-Age=604800/);
});

test("pages and migration declare the maintenance and admin controls", () => {
  const migration = readFileSync(new URL("../drizzle/0003_site_settings.sql", import.meta.url), "utf8");
  const tables = readFileSync(new URL("./site-db.ts", import.meta.url), "utf8");
  const preview = readFileSync(new URL("../app/preview-login/page.tsx", import.meta.url), "utf8");
  const login = readFileSync(new URL("../app/admin/login/page.tsx", import.meta.url), "utf8");
  const controls = readFileSync(new URL("../app/admin/site-controls.tsx", import.meta.url), "utf8");
  const shell = readFileSync(new URL("../app/admin/shell.css", import.meta.url), "utf8");
  const worker = readFileSync(new URL("../worker/index.ts", import.meta.url), "utf8");
  const viteConfig = readFileSync(new URL("../vite.config.ts", import.meta.url), "utf8");
  assert.match(migration, /CREATE TABLE IF NOT EXISTS `site_settings`/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS `admin_users`/);
  assert.match(tables, /CREATE TABLE IF NOT EXISTS site_settings/);
  assert.match(tables, /CREATE TABLE IF NOT EXISTS admin_users/);
  assert.match(preview, /סיסמת צפייה/);
  assert.match(preview, /index: false/);
  assert.match(preview, /href="\/admin\/login"/);
  assert.match(preview, /כניסת מנהל/);
  assert.match(login, /כניסה לפאנל הניהול/);
  assert.match(login, /לתצוגה מקדימה/);
  assert.match(login, /פאנל ניהול/);
  assert.match(login, /dir="ltr"/);
  assert.match(shell, /\.site-mode/);
  assert.match(shell, /\.admin-directory/);
  assert.match(shell, /min-height: 44px/);
  assert.match(worker, /staticAssetResponse/);
  assert.equal(worker.includes("pathname.startsWith(\"/_next/\")"), false);
  assert.match(controls, /מצב האתר \(בבנייה \/ פתוח לציבור\)/);
  assert.match(controls, /בבנייה — סגור לציבור/);
  assert.match(controls, /פתוח לציבור/);
  assert.match(controls, /ניהול מנהלים \(גישה לפאנל\)/);
  assert.match(controls, /https:\/\/euroclick\.co\.il\/preview-login/);
  assert.equal(controls.includes("password_hash"), false);
  assert.match(viteConfig, /binding:\s*"ASSETS"/);
  assert.match(viteConfig, /run_worker_first:\s*true/);
});

function accessEnv(db?: D1Database) {
  return {
    DB: db,
    ADMIN_EMAIL: primary,
    ADMIN_PASSWORD: secrets.password,
    ADMIN_SESSION_SECRET: secret,
  };
}

function request(pathname: string, cookie?: string, method = "GET"): Request {
  const headers = new Headers();
  if (cookie) headers.set("cookie", cookie);
  return new Request(`https://euroclick.co.il${pathname}`, { method, headers });
}

function explodingDb(): D1Database {
  return { prepare() { throw new Error("database unavailable"); } } as unknown as D1Database;
}

function memoryDb(): D1Database {
  let settingsReady = false;
  let adminsReady = false;
  const settings = new Map<string, string>();
  const admins = new Map<string, { email: string; name: string | null; password_hash: string; created_at: string; updated_at: string }>();
  const prepare = (sql: string) => {
    const text = sql.replace(/\s+/g, " ").trim();
    const exec = async (args: unknown[]) => {
      if (text.includes("CREATE TABLE IF NOT EXISTS site_settings")) {
        settingsReady = true;
        return { row: null, results: [], changes: 0 };
      }
      if (text.includes("CREATE TABLE IF NOT EXISTS admin_users")) {
        adminsReady = true;
        return { row: null, results: [], changes: 0 };
      }
      if (text.includes("SELECT value FROM site_settings")) {
        if (!settingsReady) throw new Error("no such table: site_settings");
        const value = settings.get(String(args[0]));
        return { row: value === undefined ? null : { value }, results: [], changes: 0 };
      }
      if (text.includes("INSERT INTO site_settings")) {
        if (!settingsReady) throw new Error("no such table: site_settings");
        settings.set(String(args[0]), String(args[1]));
        return { row: null, results: [], changes: 1 };
      }
      if (text.includes("SELECT email, password_hash FROM admin_users")) {
        if (!adminsReady) throw new Error("no such table: admin_users");
        const row = admins.get(String(args[0]));
        return { row: row ? { email: row.email, password_hash: row.password_hash } : null, results: [], changes: 0 };
      }
      if (text.includes("SELECT email, name, created_at FROM admin_users")) {
        if (!adminsReady) throw new Error("no such table: admin_users");
        const results = [...admins.values()].sort((a, b) => a.created_at.localeCompare(b.created_at));
        return { row: null, results, changes: 0 };
      }
      if (text.includes("SELECT email FROM admin_users")) {
        if (!adminsReady) throw new Error("no such table: admin_users");
        const row = admins.get(String(args[0]));
        return { row: row ? { email: row.email } : null, results: [], changes: 0 };
      }
      if (text.includes("INSERT INTO admin_users")) {
        if (!adminsReady) throw new Error("no such table: admin_users");
        const email = String(args[0]);
        if (admins.has(email)) throw new Error("UNIQUE constraint failed: admin_users.email");
        admins.set(email, { email, name: args[1] == null ? null : String(args[1]), password_hash: String(args[2]), created_at: String(args[3]), updated_at: String(args[4]) });
        return { row: null, results: [], changes: 1 };
      }
      if (text.includes("UPDATE admin_users")) {
        if (!adminsReady) throw new Error("no such table: admin_users");
        const row = admins.get(String(args[2]));
        if (!row) return { row: null, results: [], changes: 0 };
        row.password_hash = String(args[0]);
        row.updated_at = String(args[1]);
        return { row: null, results: [], changes: 1 };
      }
      if (text.includes("DELETE FROM admin_users")) {
        if (!adminsReady) throw new Error("no such table: admin_users");
        return { row: null, results: [], changes: admins.delete(String(args[0])) ? 1 : 0 };
      }
      throw new Error(`Unexpected SQL: ${text}`);
    };
    const statement = (args: unknown[]) => ({
      run: async () => { const result = await exec(args); return { success: true, meta: { changes: result.changes } }; },
      first: async () => (await exec(args)).row,
      all: async () => ({ results: (await exec(args)).results }),
    });
    return { bind: (...args: unknown[]) => statement(args), ...statement([]) };
  };
  return { prepare } as unknown as D1Database;
}
