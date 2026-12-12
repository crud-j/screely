# Hosted staging database readiness

**Created:** 2026-12-12 16:54 (Asia/Manila) · **Last updated:** 2026-12-12 16:54 (Asia/Manila)

## Change and authorization

The maintainer authorized staging provisioning and reauthenticated the CLI against the Screely staging project. The API's Wrangler configuration now defines a named `staging` environment. It binds `HYPERDRIVE` to `screely-staging-postgres`, backed by the direct Supabase Postgres endpoint and a dedicated runtime login. The login can connect and has no role memberships or application table grants. Hyperdrive uses TLS with query caching disabled and a staging origin connection limit of five.

This change updates `apps/api/wrangler.toml`, the [backend deployment guide](../../infrastructure/cloudflare/backend/README.md), and the [documentation index](../README.md). It implements the hosted connectivity check for ADR-006.

## How to verify

Request `/health`, `/health/live`, and `/health/ready` on the staging API. Each should return HTTP 200 with a JSON status of `ok` and `Cache-Control: no-store`. [Hosted readiness endpoint](https://screely-api-staging.screely-staging.workers.dev/health/ready).

## Validation evidence

- The Supabase metadata query confirmed the runtime login's `CONNECT` privilege and absence of role memberships, superuser, role creation, database creation, replication, or RLS bypass.
- Pytest passed the foundation API health test.
- Pywrangler's dry run and deployment reported the staging `HYPERDRIVE` binding. The deployed Worker version is `0f3f9b4a-c05b-47b5-9e46-e0558ba599f3`.
- The staging API returned HTTP 200, `status: ok`, and `Cache-Control: no-store` for liveness and readiness. Two successive hosted readiness probes succeeded against the cache-disabled binding.
- The existing staging frontend health endpoint also returned HTTP 200.
- The strict Agent Docs audit failed on the existing master architecture's single-H1 rule. The audit found 24 top-level headings in that document.
