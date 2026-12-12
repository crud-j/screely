# Backend Worker and Hyperdrive

[`apps/api/wrangler.toml`](../../../apps/api/wrangler.toml) is the active Wrangler configuration. The default environment runs liveness checks offline. The `local-db` environment uses Wrangler's local Hyperdrive emulation with `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` supplied in the shell.

For each shared environment, provision Hyperdrive using that environment's direct Supabase PostgreSQL endpoint and a least-privilege runtime role. In `apps/api/wrangler.toml`, define the named environment and its `[[env.<name>.hyperdrive]]` entry. Set `binding = "HYPERDRIVE"` and set `id` to that environment's Hyperdrive configuration ID. Configure account, routes and secrets in Cloudflare. Verify readiness in staging before routing production traffic.

Run schema migrations from a trusted host using a separate direct database credential in `DATABASE_URL`. Use a TLS-verifying connection for remote databases. The runtime uses synchronous SQLAlchemy with `pg8000` and lets Hyperdrive handle pooling.

[Cloudflare's Python Hyperdrive configuration](https://developers.cloudflare.com/hyperdrive/examples/python-workers/) · [Supabase origin setup](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/supabase/)

## Staging

From `apps/api`, run `uv run --locked pywrangler deploy --env staging`. The named environment binds `HYPERDRIVE` to `screely-staging-postgres`. Its dedicated Supabase login can connect to the database and has no application table grants. Hyperdrive uses TLS to the direct database origin and has query caching disabled.

The hosted readiness check should return HTTP 200 with `{"status":"ok"}` and `Cache-Control: no-store`. [Staging API readiness](https://screely-api-staging.screely-staging.workers.dev/health/ready).
