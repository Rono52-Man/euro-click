export const PREVIEW_COOKIE = "ec_preview";
export const PREVIEW_TTL_SECONDS = 60 * 60 * 24 * 7;
const MIN_SESSION_SECRET_LENGTH = 16;

export function parseSessionSecret(value: string | null | undefined): string | null {
  const secret = value?.trim() ?? "";
  return secret.length >= MIN_SESSION_SECRET_LENGTH ? secret : null;
}

export async function issuePreviewSession(sessionSecret: string, now = Date.now()): Promise<string> {
  const exp = Math.floor(now / 1000) + PREVIEW_TTL_SECONDS;
  const payload = base64UrlEncode(new TextEncoder().encode(JSON.stringify({ s: "preview", exp })));
  const signature = await sign(`preview:${payload}`, sessionSecret);
  return `${payload}.${signature}`;
}

export async function readPreviewSession(token: string | undefined, sessionSecret: string, now = Date.now()): Promise<{ scope: "preview" } | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const [payload, signature] = parts;
  const expected = await sign(`preview:${payload}`, sessionSecret);
  let signatureBytes: Uint8Array;
  let payloadBytes: Uint8Array;
  try {
    signatureBytes = base64UrlDecode(signature);
    payloadBytes = base64UrlDecode(payload);
  } catch {
    return null;
  }
  if (!timingSafeEqualBytes(signatureBytes, base64UrlDecode(expected))) return null;
  let body: { s?: unknown; exp?: unknown; e?: unknown };
  try {
    body = JSON.parse(new TextDecoder().decode(payloadBytes)) as { s?: unknown; exp?: unknown; e?: unknown };
  } catch {
    return null;
  }
  if (body.s !== "preview" || body.e !== undefined) return null;
  if (typeof body.exp !== "number" || !Number.isFinite(body.exp)) return null;
  if (body.exp * 1000 <= now) return null;
  if (body.exp * 1000 > now + PREVIEW_TTL_SECONDS * 1000 + 60_000) return null;
  return { scope: "preview" };
}

export function previewSessionCookie(token: string, url: URL): string {
  return `${PREVIEW_COOKIE}=${token}; ${cookieAttributes(url, PREVIEW_TTL_SECONDS)}`;
}

export function clearPreviewCookie(url: URL): string {
  return `${PREVIEW_COOKIE}=; ${cookieAttributes(url, 0)}`;
}

export async function hashPreviewPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await sha256(concat(salt, new TextEncoder().encode(password)));
  return `v1.${base64UrlEncode(salt)}.${base64UrlEncode(hash)}`;
}

export async function verifyPreviewPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(".");
  let salt: Uint8Array<ArrayBufferLike> = new Uint8Array(16);
  let expected: Uint8Array<ArrayBufferLike> = new Uint8Array(32);
  let valid = parts.length === 3 && parts[0] === "v1" && Boolean(parts[1] && parts[2]);
  if (valid) {
    try {
      const decodedSalt = base64UrlDecode(parts[1] ?? "");
      const decodedHash = base64UrlDecode(parts[2] ?? "");
      if (decodedSalt.length === 16 && decodedHash.length === 32) {
        salt = decodedSalt;
        expected = decodedHash;
      } else {
        valid = false;
      }
    } catch {
      valid = false;
    }
  }
  const actual = await sha256(concat(salt, new TextEncoder().encode(password)));
  return valid && timingSafeEqualBytes(actual, expected);
}

export async function constantTimeEqualText(left: string, right: string): Promise<boolean> {
  const [a, b] = await Promise.all([sha256(new TextEncoder().encode(left)), sha256(new TextEncoder().encode(right))]);
  return timingSafeEqualBytes(a, b);
}

function cookieAttributes(url: URL, maxAge: number): string {
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  const secure = url.protocol === "https:" || !local;
  return `HttpOnly; ${secure ? "Secure; " : ""}SameSite=Lax; Path=/; Max-Age=${maxAge}`;
}

async function sha256(bytes: Uint8Array): Promise<Uint8Array> {
  const digest = await crypto.subtle.digest("SHA-256", bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
  return new Uint8Array(digest);
}

function concat(left: Uint8Array, right: Uint8Array): Uint8Array {
  const out = new Uint8Array(left.length + right.length);
  out.set(left, 0);
  out.set(right, left.length);
  return out;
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
