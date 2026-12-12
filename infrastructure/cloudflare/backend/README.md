# Backend Worker and Hyperdrive

[`apps/api/wrangler.toml`](../../../apps/api/wrangler.toml) is the active Wrangler configuration. The default environment runs liveness checks offline. The `local-db` environment uses Wrangler's local Hyperdrive emulation with `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` supplied in the shell.

For each shared environment, provision Hyperdrive using that environment's direct Supabase PostgreSQL endpoint and a least-privilege runtime role. In `apps/api/wrangler.toml`, define the named environment and its `[[env.<name>.hyperdrive]]` entry. Set `binding = "HYPERDRIVE"` and set `id` to that environment's Hyperdrive configuration ID. Configure account, routes and secrets in Cloudflare. Verify readiness in staging before routing production traffic.

Run schema migrations from a trusted host using a separate direct database credential in `DATABASE_URL`. Use a TLS-verifying connection for remote databases. The runtime uses synchronous SQLAlchemy with `pg8000` and lets Hyperdrive handle pooling.

[Cloudflare's Python Hyperdrive configuration](https://developers.cloudflare.com/hyperdrive/examples/python-workers/) · [Supabase origin setup](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/supabase/)

## Staging

Apply the identity Alembic revisions before deploying the API. Using the migration role, grant the Hyperdrive login permission to switch to the read-only profile role within a transaction.

```sql
GRANT screely_profile_reader TO screely_staging_worker WITH INHERIT FALSE, SET TRUE;
```

The staging environment binds `HYPERDRIVE` to `screely-staging-postgres`, which connects directly to Supabase over TLS with query caching disabled. The Hyperdrive login has no direct table grants. The profile repository switches roles and sets the verified user ID for the duration of each profile transaction.

Set the staging Supabase publishable key with `pnpm exec wrangler secret put SUPABASE_PUBLISHABLE_KEY --env staging` from `apps/api`. The staging Supabase URL is set in Wrangler. From the same directory, run `uv run --locked pywrangler deploy --env staging`.

The hosted readiness check should return HTTP 200 with `{"status":"ok"}` and `Cache-Control: no-store`. [Staging API readiness](https://screely-api-staging.screely-staging.workers.dev/health/ready).

For the public catalog release, apply revision `20261212_03` and use the migration role to grant the runtime login permission to assume the catalog reader.

```sql
GRANT screely_catalog_reader TO screely_staging_worker WITH INHERIT FALSE, SET TRUE;
```

After deploying the API, verify that `/api/v1/apps` returns HTTP 200 even on an empty catalog. Verify unpublished or missing slugs return HTTP 404.

For developer submissions, apply revision `20261212_04` before deploying the API. Use the migration role to grant access to the restricted workflow functions and views.

```sql
GRANT screely_workflow TO screely_staging_worker WITH INHERIT FALSE, SET TRUE;
```

Keep Hyperdrive query caching disabled. Assign developer and moderator roles through trusted database administration in `public.user_roles`. Use separate accounts for review and follow the [submission checklist](../../../docs/08-testing/DEVELOPER_SUBMISSIONS_QA_2026-12-12.md).
