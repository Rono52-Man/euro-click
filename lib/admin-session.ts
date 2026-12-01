export const ADMIN_COOKIE = "ec_admin";
const SESSION_TTL_SECONDS = 60 * 60 * 12;
const MIN_SESSION_SECRET_LENGTH = 16;

export type AdminSecrets = {
  email: string;
  password: string;
  sessionSecret: string;
};

export function parseAdminSecrets(source: {
  email?: string | null;
  password?: string | null;
  sessionSecret?: string | null;
}): AdminSecrets | null {
  const email = source.email?.trim().toLowerCase() ?? "";
  const password = source.password ?? "";
  const sessionSecret = source.sessionSecret?.trim() ?? "";
  if (!email.includes("@") || password.length === 0 || sessionSecret.length < MIN_SESSION_SECRET_LENGTH) return null;
  return { email, password, sessionSecret };
}

export async function credentialsMatch(email: string, password: string, secrets: AdminSecrets): Promise<boolean> {
  const [emailOk, passwordOk] = await Promise.all([
    fixedEqual(email.trim().toLowerCase(), secrets.email),
    fixedEqual(password, secrets.password),
  ]);
  return emailOk && passwordOk;
}

export async function sameEmail(left: string, right: string): Promise<boolean> {
  return fixedEqual(left.trim().toLowerCase(), right.trim().toLowerCase());
}

export async function issueAdminSession(email: string, sessionSecret: string, now = Date.now()): Promise<string> {
  const exp = Math.floor(now / 1000) + SESSION_TTL_SECONDS;
  const payload = base64UrlEncode(new TextEncoder().encode(JSON.stringify({ e: email.trim().toLowerCase(), exp })));
  const signature = await sign(payload, sessionSecret);
  return `${payload}.${signature}`;
}

export async function issueSession(secrets: AdminSecrets, now = Date.now()): Promise<string> {
  return issueAdminSession(secrets.email, secrets.sessionSecret, now);
}

export async function readSession(token: string | undefined, secrets: AdminSecrets, now = Date.now()): Promise<{ email: string } | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const [payload, signature] = parts;
  const expected = await sign(payload, secrets.sessionSecret);
  let signatureBytes: Uint8Array;
  let payloadBytes: Uint8Array;
  try {
    signatureBytes = base64UrlDecode(signature);
    payloadBytes = base64UrlDecode(payload);
  } catch {
    return null;
  }
  if (!timingSafeEqualBytes(signatureBytes, base64UrlDecode(expected))) return null;
  let body: { e?: unknown; exp?: unknown; s?: unknown };
  try {
    body = JSON.parse(new TextDecoder().decode(payloadBytes)) as { e?: unknown; exp?: unknown; s?: unknown };
  } catch {
    return null;
  }
  if (body.s !== undefined) return null;
  if (typeof body.e !== "string" || typeof body.exp !== "number" || !Number.isFinite(body.exp)) return null;
  const email = body.e.trim().toLowerCase();
  if (!email.includes("@") || email.length > 200 || /\s/.test(email)) return null;
  if (body.exp * 1000 <= now) return null;
  if (body.exp * 1000 > now + SESSION_TTL_SECONDS * 1000 + 60_000) return null;
  return { email };
}

export function sessionCookie(token: string, url: URL): string {
  return `${ADMIN_COOKIE}=${token}; ${cookieAttributes(url, SESSION_TTL_SECONDS)}`;
}

export function clearSessionCookie(url: URL): string {
  return `${ADMIN_COOKIE}=; ${cookieAttributes(url, 0)}`;
}

export function safeAdminNext(value: string | null | undefined): string {
  if (!value || !value.startsWith("/admin") || value.startsWith("//") || value.includes("\\")) return "/admin";
  let url: URL;
  try {
    url = new URL(value, "https://euroclick.co.il");
  } catch {
    return "/admin";
  }
  if (url.origin !== "https://euroclick.co.il") return "/admin";
  if (url.pathname === "/admin/login" || url.pathname.startsWith("/admin/login/")) return "/admin";
  if (url.pathname !== "/admin" && !url.pathname.startsWith("/admin/")) return "/admin";
  return `${url.pathname}${url.search}${url.hash}`;
}

export function sameOriginPost(request: Request): boolean {
  const origin = request.headers.get("origin");
  const target = new URL(request.url).origin;
  if (origin) return origin === target;
  const site = request.headers.get("sec-fetch-site");
  return !site || site === "same-origin" || site === "none";
}

function cookieAttributes(url: URL, maxAge: number): string {
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  const secure = url.protocol === "https:" || !local;
  return `HttpOnly; ${secure ? "Secure; " : ""}SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

async function fixedEqual(left: string, right: string): Promise<boolean> {
  const [a, b] = await Promise.all([sha256(left), sha256(right)]);
  return timingSafeEqualBytes(a, b);
}

async function sha256(value: string): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return new Uint8Array(digest);
}

async function sign(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return base64UrlEncode(new Uint8Array(signature));
}

function timingSafeEqualBytes(left: Uint8Array, right: Uint8Array): boolean {
  const length = Math.max(left.length, right.length);
  let diff = left.length === right.length ? 0 : 1;
  for (let index = 0; index < length; index += 1) diff |= (left[index] ?? 0) ^ (right[index] ?? 0);
  return diff === 0;
}

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

function base64UrlDecode(value: string): Uint8Array {
  const padded = value.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat((4 - (value.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}
