# Backend Worker and Hyperdrive

**Created:** 2026-12-12 15:12 (Asia/Manila) · **Last updated:** 2026-12-13 21:38 (Asia/Manila)

## Phase 3B payment isolation

Use the [inventory and checkout procedure](../../../docs/01-project/development.md#run-sponsorship-pricing-locally) before changing any environment. Stop if the inventory exits nonzero. Staging requires separate authorization and defaults to paused. Keep `SIMULATED_CHECKOUT_ENABLED` off during rollout and rollback. Only the literal string `true` permits new simulated checkout in an allowed environment. Keep `SIMULATOR_KEY`, schedules, queue bindings and the limiter namespace in place. The public Worker forwards no provider access tokens or product IDs. The existing historical webhook secret is limited to the callback route.

Deploy compatible private, public and web Workers in order. Verify historical access, scheduled work, signed displays and the absence of hosted traffic before reopening simulation. Do not revert to a version capable of initiating or polling hosted sessions. Prefer a forward fix when isolation is uncertain. See the [provider decision proposal](../../../docs/11-decisions/ADR-014_sponsorship-payments_2026-12-13.md).

## Configuration

[`apps/api/wrangler.toml`](../../../apps/api/wrangler.toml) is the active Wrangler configuration. The default environment runs liveness checks offline. The `local-db` environment uses Wrangler's local Hyperdrive emulation with `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` supplied in the shell.

For each shared environment, provision Hyperdrive using that environment's direct Supabase PostgreSQL endpoint and a least-privilege runtime role. In both `apps/api/wrangler.toml` and `apps/api/edge.toml`, define the named environment and its `[[env.<name>.hyperdrive]]` entry. Set `binding = "HYPERDRIVE"` and set `id` to that environment's Hyperdrive configuration ID. Configure account, routes and secrets in Cloudflare. Verify readiness in staging before routing production traffic.

Run schema migrations from a trusted host using a separate direct database credential in `DATABASE_URL`. Use a TLS-verifying connection for remote databases. The runtime uses synchronous SQLAlchemy with `pg8000` and lets Hyperdrive handle pooling.

[Cloudflare's Python Hyperdrive configuration](https://developers.cloudflare.com/hyperdrive/examples/python-workers/) · [Supabase origin setup](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/supabase/)

## Staging

Apply the identity Alembic revisions before deploying the API. Using the migration role, grant the Hyperdrive login permission to switch to the read-only profile role within a transaction.

```sql
GRANT screely_profile_reader TO screely_staging_worker WITH INHERIT FALSE, SET TRUE;
```

The staging environment binds `HYPERDRIVE` to `screely-staging-postgres`, which connects directly to Supabase over TLS with query caching disabled. The Hyperdrive login has no direct table grants. The profile repository switches roles and sets the verified user ID for the duration of each profile transaction.

Set the staging Supabase publishable key with `pnpm exec wrangler secret put SUPABASE_PUBLISHABLE_KEY -c edge.toml --env staging` from `apps/api`. The staging Supabase URL is set in Wrangler. From that directory deploy the private FastAPI binding first with `uv run --locked pywrangler deploy --env staging`, then the public API with `pnpm exec wrangler deploy -c edge.toml --env staging`. Both configs must reference the same Hyperdrive ID. The existing API owns the RequestLimits namespace, queue consumer, schedule and secrets. The private Worker requires this namespace and has no public route. Serve both locally with `pnpm --filter @screely/api dev --env local-db --local --test-scheduled` from the repository root.

The API uses [node-postgres on Hyperdrive](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-drivers-and-libraries/node-postgres/) for readiness, current plans, the first unfiltered catalog page and active sponsorships. The default, filtered and private paths must agree on visibility. On a contract failure, follow the payment isolation rules above and retain the private binding until rollback is verified.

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

## Phase 2 discovery and media

Apply Alembic revision `20261212_05` after the developer workflow migration. It reuses the catalog reader and workflow roles. The API needs an isolated, private R2 bucket bound as `SCREENSHOTS`. Before staging deployment, provision `screely-screenshots-staging` in the same account. Keep public access disabled and use no public custom domain. Wrangler local-db uses its own emulated bucket. The R2 adapter uses the binding directly and requires no storage keys in the application environment.

Verify public reads through the media endpoint, including denial before approval and after hiding. A storage operation and PostgreSQL commit cannot be atomic. After a failed operation, compare object prefixes against discovery.screenshots.storage_key. Check both the original and /thumb. Investigate missing objects and quarantine unreferenced pairs after checking for in-flight writes. Preserve objects and database records on rollback.

Start with a small test gallery. Check Worker CPU, memory and response time with representative PNGs before enabling large uploads on a hosted plan. [Discovery QA](../../../docs/08-testing/DISCOVERY_QA_2026-12-12.md).
