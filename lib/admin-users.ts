import { hashPassword, verifyPassword } from "./passwords.ts";
import { ensureSiteTables } from "./site-db.ts";

export type ListedAdmin = {
  email: string;
  name: string;
  role: "primary" | "member";
  createdAt: string | null;
  createdLabel: string | null;
};

export type AdminDirectory = {
  admins: ListedAdmin[];
  error: boolean;
};

export type AdminMutation = "ok" | "exists" | "invalid" | "protected" | "missing" | "error";

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 200;
}

export function validPersonName(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length >= 1 && trimmed.length <= 80 && !/[\u0000-\u001F]/.test(trimmed);
}

export function validNewPassword(value: string): boolean {
  return value.length >= 8 && value.length <= 200;
}

export async function sessionIsActiveAdmin(db: D1Database | undefined, sessionEmail: string, primaryEmail: string): Promise<boolean> {
  const email = normalizeEmail(sessionEmail);
  const primary = normalizeEmail(primaryEmail);
  if (primary && email === primary) return true;
  if (!validEmail(email) || !db) return false;
  try {
    return await adminUserExists(db, email);
  } catch {
    return false;
  }
}

export async function listAdminDirectory(db: D1Database | undefined, primaryEmail: string): Promise<AdminDirectory> {
  const primary = normalizeEmail(primaryEmail);
  const admins: ListedAdmin[] = [];
  if (validEmail(primary)) {
    admins.push({ email: primary, name: "מנהל ראשי", role: "primary", createdAt: null, createdLabel: null });
  }
  if (!db) return { admins, error: true };
  try {
    await ensureSiteTables(db);
    const { results } = await db.prepare("SELECT email, name, created_at FROM admin_users ORDER BY created_at ASC")
      .all<{ email: string; name: string | null; created_at: string }>();
    for (const row of results) {
      const email = normalizeEmail(row.email);
      if (!validEmail(email) || email === primary) continue;
      admins.push({
        email,
        name: row.name?.trim() || email,
        role: "member",
        createdAt: row.created_at,
        createdLabel: createdLabel(row.created_at),
      });
    }
    return { admins, error: false };
  } catch {
    return { admins, error: true };
  }
}

export async function addAdminUser(
  db: D1Database,
  input: { name: string; email: string; password: string },
  primaryEmail: string,
): Promise<AdminMutation> {
  const email = normalizeEmail(input.email);
  const name = input.name.trim();
  if (!validEmail(email) || !validPersonName(name) || !validNewPassword(input.password)) return "invalid";
  if (email === normalizeEmail(primaryEmail)) return "protected";
  try {
    await ensureSiteTables(db);
    const existing = await db.prepare("SELECT email FROM admin_users WHERE email = ?").bind(email).first<{ email: string }>();
    if (existing) return "exists";
    const now = new Date().toISOString();
    await db.prepare("INSERT INTO admin_users (email, name, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?)")
      .bind(email, name, await hashPassword(input.password), now, now)
      .run();
    return "ok";
  } catch (error) {
    return /unique/i.test(String(error)) ? "exists" : "error";
  }
}

export async function updateAdminPassword(
  db: D1Database,
  emailInput: string,
  password: string,
  primaryEmail: string,
): Promise<AdminMutation> {
  const email = normalizeEmail(emailInput);
  if (!validEmail(email) || !validNewPassword(password)) return "invalid";
  if (email === normalizeEmail(primaryEmail)) return "protected";
  try {
    await ensureSiteTables(db);
    const result = await db.prepare("UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE email = ?")
      .bind(await hashPassword(password), new Date().toISOString(), email)
      .run();
    return (result.meta?.changes ?? 0) > 0 ? "ok" : "missing";
  } catch {
    return "error";
  }
}

export async function removeAdminUser(db: D1Database, emailInput: string, primaryEmail: string): Promise<AdminMutation> {
  const email = normalizeEmail(emailInput);
  if (!validEmail(email)) return "invalid";
  if (email === normalizeEmail(primaryEmail)) return "protected";
  try {
    await ensureSiteTables(db);
    const result = await db.prepare("DELETE FROM admin_users WHERE email = ?").bind(email).run();
    return (result.meta?.changes ?? 0) > 0 ? "ok" : "missing";
  } catch {
    return "error";
  }
}

export async function authenticateAdminUser(
  db: D1Database,
  emailInput: string,
  password: string,
): Promise<{ email: string } | null> {
  const email = normalizeEmail(emailInput);
  if (!validEmail(email) || password.length === 0 || password.length > 1024) return null;
  try {
    await ensureSiteTables(db);
    const row = await db.prepare("SELECT email, password_hash FROM admin_users WHERE email = ?")
      .bind(email)
      .first<{ email: string; password_hash: string }>();
    const ok = await verifyPassword(password, row?.password_hash ?? null);
    return ok && row ? { email: normalizeEmail(row.email) } : null;
  } catch {
    return null;
  }
}

async function adminUserExists(db: D1Database, email: string): Promise<boolean> {
  await ensureSiteTables(db);
  const row = await db.prepare("SELECT email FROM admin_users WHERE email = ?").bind(email).first<{ email: string }>();
  return row !== null;
}

function createdLabel(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("he-IL", { dateStyle: "medium", timeZone: "Asia/Jerusalem" }).format(date);
}
