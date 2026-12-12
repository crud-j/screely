# Phase 2 developer and submission QA — 2026-12-12

**Created:** 2026-12-12 21:41 (Asia/Manila) · **Last updated:** 2026-12-12 22:25 (Asia/Manila)

## Local setup

Follow [database development](../04-database/development.md) through Alembic head and pgTAP. Use the database job in [Verify](../../.github/workflows/verify.yml) for local Supabase variables and Worker flags. Run the web production build and start the local API on port 8787. With SCREELY_SUBMISSION_TEST=1, run `pnpm --filter @screely/web test:e2e submissions.spec.ts --workers=1`. The test needs Docker access to supabase_db_screely. It creates two temporary users, assigns roles locally and removes its records on exit.

## Full cycle for MOD-02 to MOD-05

1. DEV-01 — Request submissions without a token. Expect 401. Sign in without a role and visit /submit. Expect an access message.
2. DEV-02 — Assign developer to one user and moderator to another in user_roles. Open /dashboard/developer, save a name, slug and bio. Check that another owner cannot take the slug or revise the first user's app in submissions.test.sql.
3. SUB-01 — Use /submit. Enter a whitespace summary, correct it and submit. Expect the description to survive validation, then Pending review after refresh. Confirm the public app returns 404.
4. SUB-02 — Review at /admin/submissions with the second account. Reject without feedback and check for an error. Reject with feedback and verify it appears for the owner. Check the database cases for self-review and duplicate prevention.
5. SUB-03 — Revise the description and resubmit. Confirm the reviewer sees the new text. A decision against the previous attempt must return 409. Approve the revision and check that both decisions remain visible on /dashboard/developer/apps.
6. PUB-01 — Expect 404 for the approved app and developer. Use a separate moderator at /admin/publication to publish the disposable app on the local stack. Follow the [discovery checks](DISCOVERY_QA_2026-12-12.md) for screenshot approval. Clear cookies and follow the attribution link. Confirm the public API returns only slug, name and bio.

Run the identity and catalog tests serially alongside this scenario to detect regressions. For hosted testing use separately authorized accounts and isolated fixtures. Never point the local fixture helper at a hosted project.
