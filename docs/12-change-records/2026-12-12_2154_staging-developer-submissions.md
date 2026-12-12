# Developer submissions on staging — 2026-12-12

**Created:** 2026-12-12 21:54 (Asia/Manila) · **Last updated:** 2026-12-12 21:54 (Asia/Manila)

## Release scope

The maintainer requested [draft PR #5](https://github.com/crud-j/screely/pull/5), CI, staging deployment and an end-to-end check. The workspace and database jobs [passed on f5034ba](https://github.com/crud-j/screely/actions/runs/48981523228), including the identity, public catalog and submission browser step. Both staging Worker dry runs passed.

## Migration and deployment

The CLI initially returned 403. After reauthentication the SQL command could not parse the saved profile name. A temporary CLI home allowed the linked SQL command to run without changing the saved profile. Preflight verified the staging project, revision 20261212_03 and existing catalog role. The transaction applied Alembic-generated SQL for 20261212_04 and the [runtime grant](../../infrastructure/cloudflare/backend/README.md#staging). Postflight confirmed the login can assume the workflow role without inheriting it. The authenticated client role lacks schema usage.

Cloudflare reported each active version at 100% of staging traffic.

| Worker              | Active version                       | Previous version                     |
| ------------------- | ------------------------------------ | ------------------------------------ |
| screely-api-staging | aa144455-9939-48e4-be06-70b2d16ec393 | 556f6d92-4974-4d05-950c-2ef407a191ed |
| screely-web-staging | c8f32813-c817-43c4-be49-af48512b4c1c | b261cfb0-1fc6-48cf-8940-f8a573866511 |

For rollback, restore the previous web version then the previous API version. Retain the schema and data. Recheck readiness and public browsing.

## Hosted verification

Two separate Chromium sessions exercised the [QA workflow](../08-testing/DEVELOPER_SUBMISSIONS_QA_2026-12-12.md) against the staging Workers and hosted Supabase.

- Readiness returned HTTP 200 and anonymous submission access returned 401. Both temporary accounts signed in and displayed the correct account ID. Submission access was denied without a developer role.
- The developer saved a profile, corrected an invalid summary without losing the description, submitted an app and refreshed the pending status. The private app returned 404. The developer could not access moderation.
- The moderator had to supply a rejection reason. The developer saw the feedback and revised the description. The moderator saw the new text and approved it. Both attempts remained visible. PostgreSQL recorded two pending events, one rejection and one approval.
- Approval left the public app and developer routes at 404. A controlled SQL update published only the disposable app. Signed-out navigation reached its developer byline and profile. The public profile API returned only slug, name and bio.
- Both temporary Auth deletions returned HTTP 200. Follow-up checks found zero fixture accounts, profiles, apps, submissions or history events. Both public fixture routes returned 404 again. The catalog was empty and API readiness returned 200.
- The strict Agent Docs Kit 2.1.1 audit flagged the existing 24 top-level headings in the master architecture. The baseline remains unchanged.
