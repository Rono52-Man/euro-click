# Euro Click

Source export from the Euro Click Site.

## Runtime configuration

Set ADMIN_EMAIL to the administrator account email in your hosting environment. Administrative access is disabled until it is configured.

Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET as server-side secrets.

The application uses Cloudflare Workers and a D1 binding named DB. Apply the SQL migrations in drizzle/ when creating a new database. Existing orders and catalog settings require a separate database export. Authentication currently uses ChatGPT authenticated-user headers supplied by the Sites hosting platform. A different host requires an equivalent trusted authentication integration. Stripe return URLs currently point to the existing Site domain.

This repository contains source files and assets. Runtime data and secrets are managed by the hosting platform.
