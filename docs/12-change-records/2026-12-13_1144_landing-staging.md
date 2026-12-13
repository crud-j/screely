# Redesigned landing page on staging — 2026-12-13

**Created:** 2026-12-13 11:44 (Asia/Manila) · **Last updated:** 2026-12-13 11:44 (Asia/Manila)

## Scope and release

The owner requested [PR #9](https://github.com/crud-j/screely/pull/9), passing CI, a staging deployment and desktop and mobile verification. The [concealed zipper](../3-architecture/TDD_LANDING_ZIPPER_2026-12-13.md) connects the black introduction to the screen library.

The [first run](https://github.com/crud-j/screely/actions/runs/49061979929) found that the public catalog test looked for Browse apps on the introduction. The [test](../../apps/web/tests/e2e/catalog.spec.ts) now waits for the introduction, opens the library and follows Browse apps. Its fixture, pagination and publication checks are unchanged. Both jobs in the [next run](https://github.com/crud-j/screely/actions/runs/49062450156) passed at `ad87cf7`.

The staging OpenNext bundle used the committed tree at `24ef22a` with the staging web origin and indexing disabled. Only the catalog test changed in `ad87cf7`. The frozen offline dependency check, OpenNext build, local Worker health check and Wrangler dry runs passed. Cloudflare confirmed version `2d62b551-f13c-470d-800b-d32d512e296a` serving 100% of traffic for `screely-web-staging`. The API, database and production were unchanged.

## Hosted verification

- All 15 [homepage tests](../../apps/web/tests/e2e/home.spec.ts) passed against [staging](https://screely-web-staging.screely-staging.workers.dev/) using Playwright with a staging base URL and no local server. Follow [HOME-01 through HOME-09](../08-testing/LANDING_HERO_QA_2026-12-13.md) to repeat the checks.
- At 1440 × 900 and touch-emulated 390 × 844, all seven scenes fit the viewport width. The black surface shifted during the drag. The fully opened library had no visible seam, pull or clipping. The logo at the footer reversed the animation and restored the introduction. Browse apps reached the public catalog at both widths.
- Both browsers decoded all 60 screenshots and ten app icons from the Apple image CDN. Both footers changed frames. The GIFs continue to animate under reduced motion as described in the [footer decision](2026-12-13_0135_footer-gif.md). No page exceptions or HTTP errors were observed in the walkthrough.
- Web health and API readiness returned HTTP 200. The staging canonical URL and noindex directive were present. All 15 hosted story, footer and branding assets matched the repository SHA-256 hashes.
- `npx --yes @ghostbyte/agent-docs-kit@2.1.1 audit documentation --strict` reported the existing 24 top-level headings in the [master architecture](../3-architecture/MASTER-ENTERPRISE-ARCHITECTURE.md). That document was unchanged.

Chromium covered desktop and emulated mobile input. Physical phones and Safari were not tested. For rollback, restore web Worker version `a9fbc5e2-e3af-4623-8cdf-058f59115f05` on staging and repeat the web and API health checks.
