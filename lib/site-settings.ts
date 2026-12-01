import { constantTimeEqualText, hashPreviewPassword, verifyPreviewPassword } from "./preview-session.ts";
import { getSetting, setSetting } from "./site-db.ts";

export const MAINTENANCE_KEY = "maintenance_mode";
export const PREVIEW_HASH_KEY = "preview_password_hash";

export type SiteModeStatus = {
  maintenance: boolean;
  previewStored: boolean;
  previewFromEnv: boolean;
  settingsError: boolean;
};

export function maintenanceModeFromStored(value: string | null | undefined): boolean {
  return value !== "0";
}

export async function maintenanceEnabled(db: D1Database | undefined): Promise<boolean> {
  if (!db) return true;
  try {
    return maintenanceModeFromStored(await getSetting(db, MAINTENANCE_KEY));
  } catch {
    return true;
  }
}

export async function setMaintenanceMode(db: D1Database, enabled: boolean): Promise<void> {
  await setSetting(db, MAINTENANCE_KEY, enabled ? "1" : "0");
}

export async function setPreviewPassword(db: D1Database, password: string): Promise<void> {
  if (password.length < 8 || password.length > 200) throw new Error("invalid preview password");
  await setSetting(db, PREVIEW_HASH_KEY, await hashPreviewPassword(password));
}

export async function describeSiteMode(db: D1Database | undefined, envPassword: string | undefined): Promise<SiteModeStatus> {
  const previewFromEnv = Boolean(envPassword?.trim());
  if (!db) return { maintenance: true, previewStored: false, previewFromEnv, settingsError: true };
  try {
    const [maintenanceValue, hash] = await Promise.all([
      getSetting(db, MAINTENANCE_KEY),
      getSetting(db, PREVIEW_HASH_KEY),
    ]);
    return {
      maintenance: maintenanceModeFromStored(maintenanceValue),
      previewStored: Boolean(hash?.trim()),
      previewFromEnv,
      settingsError: false,
    };
  } catch {
    return { maintenance: true, previewStored: false, previewFromEnv, settingsError: true };
  }
}

export async function checkPreviewPassword(
  db: D1Database | undefined,
  envPassword: string | undefined,
  password: string,
): Promise<"ok" | "invalid" | "unconfigured"> {
  if (password.length > 1024) return "invalid";
  if (db) {
    try {
      const hash = (await getSetting(db, PREVIEW_HASH_KEY))?.trim() ?? "";
      if (hash) return await verifyPreviewPassword(password, hash) ? "ok" : "invalid";
    } catch {
      return "unconfigured";
    }
  }
  const fallback = envPassword?.trim() ?? "";
  if (!fallback) return "unconfigured";
  return await constantTimeEqualText(password, fallback) ? "ok" : "invalid";
}

export async function previewLoginAvailable(
  db: D1Database | undefined,
  envPassword: string | undefined,
  sessionSecret: string | undefined,
): Promise<boolean> {
  if (!sessionSecret || sessionSecret.trim().length < 16) return false;
  if (db) {
    try {
      const hash = (await getSetting(db, PREVIEW_HASH_KEY))?.trim() ?? "";
      if (hash) return true;
    } catch {
      return false;
    }
  }
  return Boolean(envPassword?.trim());
}
