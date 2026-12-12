# Developer profiles and submissions — 2026-12-12

**Created:** 2026-12-12 21:31 (Asia/Manila) · **Last updated:** 2026-12-12 21:41 (Asia/Manila)

**Status:** Approved. Implemented on the feature branch.

## Scope and plan

Extend the read-only catalog with MEA MOD-02 through MOD-05. First add owner and review restrictions to PostgreSQL, then authenticated FastAPI operations, then Next.js forms and public attribution. Finish with local database, Worker and browser checks. Team invitations, verification administration, media uploads and publication controls remain separate work.

## Design and interfaces

- A server-assigned developer can create one profile and edit its name and bio at /dashboard/developer. A stable slug identifies it. Only profiles associated with published apps appear on /developers/[slug]. No private account IDs appear publicly.
- At /submit a developer provides an app slug, name, summary and description. /dashboard/developer/apps shows their submissions and status. Submission creates a PENDING_REVIEW app. Rejected entries can be revised and resubmitted by the owner.
- At /admin/submissions a moderator can approve or reject another person's pending submission. Require a rejection reason. Approval remains distinct from publication. No public write access or self-assigned roles.
- FastAPI validates the Supabase bearer token, reads trusted roles and enforces ownership in PostgreSQL. Return 401 for missing sessions, 403 for missing roles, 404 for hidden records, 409 on duplicate or stale actions, 422 for invalid input and 503 when dependencies fail. Show safe errors without credentials.

## Data and rollback

After 20261212_03 add developer_profiles, nullable ownership on apps for existing listings, app_submissions with one record per attempt, and app_status_history. Serialize decisions and preserve history transactionally. Use restricted runtime privileges. Keep the public reader published-only. Direct client writes would bypass the API checks and are excluded.

Deploy database and runtime grants before API and web. Revert Workers in reverse order and retain populated tables. Only downgrade an empty local test schema.

## Test plan and decisions

Verify developer isolation, role denial, duplicate slugs, validation, self-review denial, rejection and resubmission, stale decisions, private approval and public attribution after controlled publication. Run signed-in browser tests alongside existing public catalog and identity tests.

2026-12-12 — Owner approved server-assigned developer and moderator roles and the separate publication step. [Full-cycle QA](../08-testing/DEVELOPER_SUBMISSIONS_QA_2026-12-12.md).

## Built versus proposed

GET and POST /api/v1/developers/me/profile manage the owner profile. GET /api/v1/developers/{slug} uses catalog row security. GET /api/v1/submissions lists attempts in pages of 20 with review=true for the moderator queue. POST to the same path creates an attempt, with previous identifying the rejected attempt for a revision. POST /api/v1/submissions/{attempt}/review accepts a decision and feedback. Restricted views and functions in the workflow schema check the transaction-local subject. A row lock serializes competing decisions. There is no publication endpoint.
