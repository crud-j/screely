# Public catalog staging rollout, 2026-12-12

**Created:** 2026-12-12 21:21 (Asia/Manila) · **Last updated:** 2026-12-12 21:21 (Asia/Manila)

## Change and authorization

The maintainer requested a draft PR, passing GitHub Actions, and a staging rollout with signed-out browser verification. Both **Verify** jobs passed on catalog commit `93d290140265107ba1abd4629257c9081fa4eee9` before deployment. The database job reported seven pgTAP checks and two passing Chromium tests. [Draft PR #4](https://github.com/crud-j/screely/pull/4) · [Predeployment workflow](https://github.com/crud-j/screely/actions/runs/48978327767).

## Deployment and recovery

The CLI returned HTTP 403 for the linked database. The authenticated Supabase SQL Editor confirmed the starting revision was `20261212_02`. It applied the SQL from Alembic revision `20261212_03` and the staging role grant in one transaction. The postflight confirmed catalog RLS, the runtime login's ability to assume the reader without inheriting it, and the reader's lack of write and internal-ID privileges.

Both Worker dry runs passed. Cloudflare reported that the following versions serve 100% of staging traffic.

| Worker                | Active version                         | Previous version                       |
| --------------------- | -------------------------------------- | -------------------------------------- |
| `screely-api-staging` | `556f6d92-4974-4d05-950c-2ef407a191ed` | `1ce410f8-8d9b-4aab-b215-05ae81c8b570` |
| `screely-web-staging` | `b261cfb0-1fc6-48cf-8940-f8a573866511` | `35b22f77-ba78-4612-8a83-e7e64979d5de` |

For application rollback, restore the previous frontend version, then the previous API version. Keep the catalog schema and verify liveness and readiness. [Backend deployment guide](../../infrastructure/cloudflare/backend/README.md#staging).

## Verification

- The [API readiness probe](https://screely-api-staging.screely-staging.workers.dev/health/ready) returned HTTP 200 through Hyperdrive. The new catalog API returned HTTP 200 with an empty list before fixtures were added.
- A fresh Chromium context with no session cookies reached the [public catalog](https://screely-web-staging.screely-staging.workers.dev/apps) from the home page, navigated through two result pages, and opened a published app detail with its name, description, and page metadata.
- The web and API detail routes returned HTTP 404 for draft, suspended, and missing entries. The catalog API returned only the public detail fields.
- After the check, all 23 disposable entries were archived. The public catalog and API returned HTTP 200 with an empty state, and the formerly published fixture detail returned HTTP 404.
- The Agent Docs Kit 2.1.1 strict audit failed on the existing master architecture's 24 H1 headings. The other reported checks passed.
