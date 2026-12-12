# Developer profiles and submission review — 2026-12-12

**Created:** 2026-12-12 21:43 (Asia/Manila) · **Last updated:** 2026-12-12 21:43 (Asia/Manila)

## Why and scope

[Merged catalog PR #4](https://github.com/crud-j/screely/pull/4) at 25a7c1f after both checks passed on 97c32b3. Both [main jobs](https://github.com/crud-j/screely/actions/runs/48980034971) also passed. Those results cover the catalog.

Branch codex/developer-submissions extends that baseline with the [approved design](../3-architecture/TDD_DEVELOPER_SUBMISSIONS_2026-12-12.md). Developer ownership, immutable submission snapshots, review decisions and status events use Alembic revision 20261212_04. Next.js server actions call authenticated FastAPI routes. The public profile and attribution link require a published app. The database workflow in Verify now runs the new Chromium test serially with identity and catalog.

## Local evidence

- Applied the revision to local Supabase. Migration graph has one head. All 26 pgTAP assertions passed, including isolation, duplicate slugs, self-review, stale decisions and history.
- pnpm check passed after correcting the environment type guard and formatting a new test. Nine Python tests and one web unit test passed along with lint, formatting, type checks and production build.
- Pywrangler local-db readiness returned HTTP 200. The API deployment dry run completed. A frozen offline WSL installation resolved the Linux workspace path mismatch. OpenNext built and its web Worker health probe returned HTTP 200.
- The [full-cycle browser suite](../08-testing/DEVELOPER_SUBMISSIONS_QA_2026-12-12.md) passed all three tests on the Next.js production server against local Pywrangler and Supabase. It covered validation with field retention, rejection feedback, revision, private approval, controlled local publication and signed-out attribution. Test users and disposable fixtures were removed. No local apps or developer profiles remained.
- Agent Docs Kit 2.1.1 strict documentation audit failed on the existing 24 H1 headings in the master architecture. The baseline was left intact.

## Release boundary and rollback

New changes are local. Hosted CI, migration, runtime grant and staging verification remain pending for this increment. Follow the [Worker instructions](../../infrastructure/cloudflare/backend/README.md) before rollout. Restore previous web and API Workers to roll back, retaining populated tables. No publication control, team invitations or developer verification administration was added.
