declare namespace Cloudflare {
  interface Env {
    ADMIN_EMAIL?: string;
    DB?: D1Database;
    STRIPE_SECRET_KEY?: string;
    STRIPE_WEBHOOK_SECRET?: string;
    BUCKET?: R2Bucket;
  }
}
