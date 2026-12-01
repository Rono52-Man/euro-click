import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  clearSessionCookie,
  credentialsMatch,
  issueAdminSession,
  issueSession,
  parseAdminSecrets,
  readSession,
  safeAdminNext,
  sessionCookie,
} from "./admin-session.ts";

const secrets = {
  email: "admin@euroclick.co.il",
  password: "correct horse battery",
  sessionSecret: "session-secret-value",
};

test("admin access is closed until email, password, and session secret are set", () => {
  assert.equal(parseAdminSecrets({}), null);
  assert.equal(parseAdminSecrets({ email: secrets.email, password: secrets.password, sessionSecret: "short" }), null);
  assert.equal(parseAdminSecrets({ email: "not-an-email", password: secrets.password, sessionSecret: secrets.sessionSecret }), null);
  assert.ok(parseAdminSecrets(secrets));
});

test("password and email checks reject mismatches without accepting header identity", async () => {
  assert.equal(await credentialsMatch(secrets.email, secrets.password, secrets), true);
  assert.equal(await credentialsMatch(secrets.email, "wrong-password", secrets), false);
  assert.equal(await credentialsMatch("other@euroclick.co.il", secrets.password, secrets), false);
});

test("login cookie is signed, httpOnly, secure on https, and logout clears it", async () => {
  const url = new URL("https://euroclick.co.il/api/admin/session");
  const token = await issueSession(secrets, 1_700_000_000_000);
  const cookie = sessionCookie(token, url);
  assert.match(cookie, /^ec_admin=/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /SameSite=Lax/);
  assert.deepEqual(await readSession(token, secrets, 1_700_000_000_000), { email: secrets.email });
  assert.equal(await readSession(`${token}tampered`, secrets, 1_700_000_000_000), null);
  const [payload, signature] = token.split(".");
  const forged = `${payload}.${signature?.slice(0, -1)}A`;
  assert.equal(await readSession(forged, secrets, 1_700_000_000_000), null);
  assert.equal(await readSession(token, secrets, 1_700_000_000_000 + 13 * 60 * 60 * 1000), null);
  assert.match(clearSessionCookie(url), /Max-Age=0/);
  assert.match(clearSessionCookie(url), /Secure/);
});

test("a signed session keeps that admin email, including admins other than the primary account", async () => {
  const now = 1_700_000_000_000;
  const token = await issueAdminSession("Amit@EuroClick.co.il", secrets.sessionSecret, now);
  assert.deepEqual(await readSession(token, secrets, now), { email: "amit@euroclick.co.il" });
  assert.equal(await readSession(token, { ...secrets, sessionSecret: "another-session-secret" }, now), null);
  assert.equal(await readSession(await issueAdminSession("not-an-email", secrets.sessionSecret, now), secrets, now), null);
});

test("return path stays inside the admin area", () => {
  assert.equal(safeAdminNext("/admin/catalog"), "/admin/catalog");
  assert.equal(safeAdminNext("https://evil.example/admin"), "/admin");
  assert.equal(safeAdminNext("//evil.example/admin"), "/admin");
  assert.equal(safeAdminNext("/admin/login"), "/admin");
});

test("404 and the app shell no longer use the starter title", () => {
  const layout = readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");
  const missing = readFileSync(new URL("../app/not-found.tsx", import.meta.url), "utf8");
  assert.equal(layout.includes("Starter Project"), false);
  assert.match(missing, /הדף לא נמצא \| יורו קליק/);
  assert.match(missing, /noindex|index: false/);
  assert.match(missing, /href="\/"/);
});
