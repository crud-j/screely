# Read-only public application catalog, 2026-12-12

**Created:** 2026-12-12 18:50 (Asia/Manila) · **Last updated:** 2026-12-12 18:50 (Asia/Manila)

## Change and authorization

The maintainer requested merging persistent identity PR #3 and beginning Phase 2 with a read-only catalog. GitHub merged PR #3 into `main` as `8afa3a0e8719ffc471ccb20bb9c338dff97b9856`. The application catalog is a separate change on `codex/application-catalog`. [Merged PR](https://github.com/crud-j/screely/pull/3) · [Post-merge workflow](https://github.com/crud-j/screely/actions/runs/48964508783).

The catalog adds `/apps` and `/apps/[slug]` and the corresponding public FastAPI endpoints. Supabase holds the catalog records. The dedicated Hyperdrive reader exposes only published rows through PostgreSQL RLS. The list shows up to 20 apps per page, and detail pages use each app's name and summary in page metadata. [Technical design](../3-architecture/TDD_PUBLIC_CATALOG_2026-12-12.md).

## How to verify

Use the [catalog QA checklist](../08-testing/PUBLIC_CATALOG_QA_2026-12-12.md) against local Supabase. The database workflow applies Alembic, runs pgTAP, loads the disposable fixtures, and runs the identity and catalog Chromium specs. A hosted catalog rollout requires applying revision `20261212_03` and setting the reader membership for the hosted Hyperdrive login before deploying the Workers. [Backend deployment guide](../../infrastructure/cloudflare/backend/README.md#staging).

## Verification evidence

- `pnpm check` passed, including formatting, lint, type checks, unit tests, and the production Next.js build. Alembic applied revision `20261212_03` locally and the migration graph check passed.
- Local pgTAP passed seven checks. The catalog reader could select published rows and had no write or internal-ID access.
- The local Pywrangler API returned HTTP 200 for readiness, both list pages, and the published detail. Draft and suspended detail requests returned HTTP 404, and an invalid page number returned HTTP 422.
- Three Playwright tests passed against Next.js. The catalog test also passed against the local OpenNext Worker. These checks covered navigation, pagination, metadata, and HTTP 404 for draft, suspended, invalid, and missing slugs. The documented fixture import succeeded, the 23 disposable catalog rows were removed, and the API and OpenNext page returned HTTP 200 in the empty state.
- The OpenNext build and Wrangler staging dry run passed. Git Bash accepted the updated CI shell script. The catalog branch was verified locally and has no hosted deployment.
- The Agent Docs Kit 2.1.1 strict audit failed on the existing master architecture's 24 H1 headings. The other reported checks passed.
