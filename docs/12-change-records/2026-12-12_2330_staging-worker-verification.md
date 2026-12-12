# Worker reliability on staging — 2026-12-12

**Created:** 2026-12-12 23:30 (Asia/Manila) · **Last updated:** 2026-12-12 23:30 (Asia/Manila)

## Rollout

The maintainer requested a fix and new staging checks before merging [PR #6](https://github.com/crud-j/screely/pull/6). After [both jobs passed on e6ce4db](https://github.com/crud-j/screely/actions/runs/48990630829), Pywrangler deployed API version 740435d0-2957-43fc-88c5-93b440da6d8e. Cloudflare confirmed 100% traffic. The web runtime was unchanged at cfe2f460-558a-46a4-8de3-e6568934a440. The [fix record](2026-12-12_2309_worker-reliability.md) describes the changes and API rollback. No billing, schema or bucket changes were required.

## Regression evidence

- Before deployment two of five simultaneous reads returned 503. After deployment six bursts of the same five direct requests all returned 200. Test apps, terms, sitemap, readiness and public collections together, without client retries.
- The updated API returned 201 for a 640 × 360 browser PNG at 170 ms of CPU. The initial rollout's separate 640 × 360 diagnostic used 733 ms. The captures differed in content. These timings describe individual requests. A 1920 × 1080 screenshot took 424 ms and returned 201.
- Wrangler tail recorded 379 API events in the observation window, including deployment probes, both Chromium flows and both sets of bursts and the post-cleanup probes. There were no HTTP 5xx responses and no exceededCpu outcomes. Median CPU was 22 ms, p95 was 224 ms and maximum CPU was 442 ms. This does not establish a sustained load capacity. Monitor cold starts, simultaneous requests and uploads near the file and pixel limits before increasing traffic.

## Hosted workflow

Both runs used fresh Supabase accounts and the deployed UI. The fixture assigned the developer and moderator roles after verifying the unprivileged submission denial.

- A moderator created a tag. A developer classified an app and resubmitted after rejection. Approval left it private until publication.
- Both screenshots generated 320-pixel previews through private R2. Selecting a primary image worked. The public image returned 404 until independent approval. Original dimensions matched the uploads. Hiding restored 404. Removal deleted both object pairs, confirmed with Wrangler.
- Signed-out category and tag routes, keyword search, platform exclusion, sorting and combined filters worked. Public pages showed the gallery and linked developer. Canonical URL, Open Graph image, SoftwareApplication JSON-LD, staging robots restrictions and sitemap checks passed.
- Favorite add, owner isolation and removal passed. A private collection accepted the app, shared it publicly, persisted a position change and returned 404 after the owner revoked sharing.

## Cleanup

The first run completed including fixture removal. The second passed the application assertions, then the Supabase management CLI returned 403 on the history query and stopped the cleanup script. After reauthentication, the history showed two pending events, a rejection and an approval. Matched the two accounts by slug, event actor, role in the transaction, test email pattern and creation window. Both Auth deletions returned 200. SQL confirmed no remaining test accounts, labels, profiles, apps, screenshots, favorites, collections or memberships. The catalog was empty and readiness returned 200. Both deleted public pages and the removed image returned 404.

The strict Agent Docs Kit 2.1.1 audit continues to flag the existing 24 H1 headings in the master architecture.
