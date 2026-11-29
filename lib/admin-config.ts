import { env } from "cloudflare:workers";

export function adminEmail(): string {
  return env.ADMIN_EMAIL?.trim().toLowerCase() ?? "";
}
