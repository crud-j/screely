# Local database readiness

**Created:** 2026-12-12 15:11 (Asia/Manila) · **Last updated:** 2026-12-12 15:11 (Asia/Manila)

## Change and authorization

The maintainer requested local Supabase startup, pgTAP, and an HTTP 200 response from the Worker readiness endpoint. During initial startup, the local Storage container failed its health check and Supabase stopped the stack. Screely's object storage decision is open, so local configuration disables Storage. The Worker verification script now accepts `api-db` to exercise the local database-backed readiness check.

## Verification

- `supabase start` completed with Postgres and Auth healthy.
- `supabase test db --local` passed the pgTAP smoke test.
- `pnpm verify:workers api-db` started Workerd with the local `HYPERDRIVE` binding. `/health`, `/health/live`, and `/health/ready` all returned HTTP 200. The readiness response came from a successful `SELECT 1` through the configured local PostgreSQL connection.
- `pnpm check` and the Chromium Playwright smoke test passed on Windows.

The local binding uses Wrangler's direct local PostgreSQL transport. The separate hosted staging check verifies Cloudflare Hyperdrive itself. [Run the local checks](../04-database/development.md).
