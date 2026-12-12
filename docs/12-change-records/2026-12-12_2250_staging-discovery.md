# Phase 2 discovery on staging — 2026-12-12

**Created:** 2026-12-12 22:50 (Asia/Manila) · **Last updated:** 2026-12-12 23:00 (Asia/Manila)

## Release scope

The maintainer requested [draft PR #6](https://github.com/crud-j/screely/pull/6), CI, a private R2 bucket, a staging rollout and [end-to-end verification](../08-testing/DISCOVERY_QA_2026-12-12.md). Both GitHub Actions jobs [passed on d808668](https://github.com/crud-j/screely/actions/runs/48985975132) before provisioning. This rollout leaves the PR open and production unchanged.

## Infrastructure and migration

- Created the Standard R2 bucket screely-screenshots-staging. Wrangler reported public r2.dev access disabled and no custom domains.
- Verified the linked staging project after Supabase reauthentication. Used a temporary CLI home for the SQL command because it could not parse the named profile. Applied Alembic-generated SQL in a guarded transaction from 20261212_04 to 20261212_05. Checked the revision, 15 seeded terms, catalog reads and the runtime login's ability to assume the workflow role without inheriting it. Direct authenticated clients lack discovery schema usage.
- Deployed the Python API with Hyperdrive and R2, then the OpenNext web Worker with the staging origin and indexing disabled. Cloudflare reported each version at 100% of staging traffic.

| Worker              | Active version                       | Previous version                     |
| ------------------- | ------------------------------------ | ------------------------------------ |
| screely-api-staging | ba2731f2-f655-4c85-9043-21f607fd6667 | aa144455-9939-48e4-be06-70b2d16ec393 |
| screely-web-staging | cfe2f460-558a-46a4-8de3-e6568934a440 | c8f32813-c817-43c4-be49-af48512b4c1c |

For rollback, restore the previous web version followed by the previous API version. Preserve the database and R2 objects. Recheck readiness and public browsing.

## Hosted checks

- API readiness returned 200 and anonymous submission access returned 401. Separate Chromium sessions signed in to Supabase. Submission access required a server-assigned developer role.
- A moderator created a tag. A developer selected a category, tags and platform, fixed a validation error and submitted an app. The moderator rejected it with feedback and approved the revision. The app and developer page still returned 404 before publication.
- With a 320 × 180 PNG, the developer uploaded, previewed and set the primary screenshot. The moderator published the app. Anonymous image access returned 404 until the moderator approved the screenshot separately, then returned 200. The app API reported the correct cover, primary flag and tags. Wrangler read both stored objects from the private bucket.
- Signed-out Chromium checks covered category and tag pages, keyword search, platform exclusion and the popularity sort option. A second page beyond the results was empty. Combined filters found the app. The app showed its gallery and linked to the public developer profile. The public profile API returned only slug, name and bio.
- Verified the absolute canonical and Open Graph image URLs, SoftwareApplication JSON-LD, noindex, robots denial and exclusion from the staging web sitemap. The API sitemap returned 200 with the published app on a later check after an unexpected response.
- The collection started private. The owner added the app and shared the collection. An anonymous request returned 200 and included the app. Changing its position to 5 was reflected in the public API. Revoking sharing restored 404.
- Hiding the screenshot restored public denial. Removal through the developer UI removed the database entry. Wrangler confirmed that the original and thumbnail no longer existed.
- The first favorite save returned an error. On a separate fixture, the owner saved the app, verified it in the dashboard, then removed it. A second signed-in account saw an empty favorites list before and after removal.
- The strict Agent Docs Kit 2.1.1 audit failed only on the pre-existing 24 H1 headings in the master architecture.

## Test boundaries and cleanup

These checks passed across multiple runs. After the browser exercised submission, approval and publication, follow-up checks used disposable SQL fixtures at the approved or published stage. One reused the earlier test upload for removal. The test harness retried transient reads and waited for page activity to settle before some writes. It did not automatically replay failed writes. One published app allowed a sort option check but could not establish relative ranking.

Removed temporary Auth accounts, profiles, labels, apps and library data. Removed leftover test object pairs from interrupted runs with Wrangler. Follow-up SQL found zero test accounts, labels, profiles, apps, screenshot rows, favorites, collections and memberships. The catalog was empty. Readiness, public browsing, collections, robots and sitemap returned 200. Anonymous submissions returned 401 and the removed image returned 404.

## Reliability and follow-up

The staging runs surfaced intermittent Worker CPU exhaustion and HTTP 503 responses during overlapping requests. A 640 × 360 browser capture initially failed to upload. A later upload succeeded, with an authenticated 320-pixel preview and public denial. Direct Wrangler reads confirmed a 640-pixel original and 320-pixel thumbnail in R2. One refresh after selecting the primary image failed. A separate API upload of the same dimensions took 733 ms of CPU. A later publication attempt on a fresh fixture returned a temporary error.

Recheck the Worker CPU budget with representative uploads and measure database contention before production. The database guard waits about 1.3 seconds for a busy connection while some staging requests took more than two seconds. No paid plan changes were made. Keep staging indexing disabled.
