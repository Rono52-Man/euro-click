const ITERATIONS = 100_000;
const SALT_BYTES = 16;
const HASH_BYTES = 32;

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const hash = await pbkdf2(password, salt, ITERATIONS);
  return `pbkdf2.${ITERATIONS}.${base64UrlEncode(salt)}.${base64UrlEncode(hash)}`;
}

export async function verifyPassword(password: string, stored: string | null): Promise<boolean> {
  const parsed = parseStored(stored);
  const salt = parsed?.salt ?? new Uint8Array(SALT_BYTES);
  const expected = parsed?.hash ?? new Uint8Array(HASH_BYTES);
  const actual = await pbkdf2(password, salt, ITERATIONS);
  const equal = timingSafeEqualBytes(actual, expected.length === actual.length ? expected : new Uint8Array(actual.length));
  return parsed !== null && expected.length === HASH_BYTES && equal;
}

function parseStored(stored: string | null): { salt: Uint8Array; hash: Uint8Array } | null {
  if (!stored) return null;
  const parts = stored.split(".");
  if (parts.length !== 4 || parts[0] !== "pbkdf2" || parts[1] !== String(ITERATIONS) || !parts[2] || !parts[3]) return null;
  try {
    const salt = base64UrlDecode(parts[2]);
    const hash = base64UrlDecode(parts[3]);
    if (salt.length !== SALT_BYTES || hash.length !== HASH_BYTES) return null;
    return { salt, hash };
  } catch {
    return null;
  }
}

async function pbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: salt.buffer.slice(salt.byteOffset, salt.byteOffset + salt.byteLength) as ArrayBuffer, iterations },
    key,
    HASH_BYTES * 8,
  );
  return new Uint8Array(bits);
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
