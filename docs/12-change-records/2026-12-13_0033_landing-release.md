# Landing page staging release — 2026-12-13

**Created:** 2026-12-13 00:33 (Asia/Manila) · **Last updated:** 2026-12-13 00:33 (Asia/Manila)

## Why

[PR #7](https://github.com/crud-j/screely/pull/7) introduces Screely as a place to discover apps, explore interface design and collect references, following sections 1, 2 and 5 of the [master architecture](../3-architecture/MASTER-ENTERPRISE-ARCHITECTURE.md). The homepage now labels the [editorial gallery](2026-12-12_2357_landing-page.md) as App Store picks. Its ten examples depend on Apple-hosted images and manually maintained listing data. Visitors can carry a search into the published PostgreSQL catalog. Favorites and collections use catalog entries. The gallery does not publish, seed or modify app records.

## Rollout and rollback

Both [GitHub Actions jobs](https://github.com/crud-j/screely/actions/runs/48997254579) passed for 1f2be8e. Prettier, web lint, type checking, three unit tests, the production build and three [homepage browser tests](../../apps/web/tests/e2e/home.spec.ts) also passed locally. The separate Agent Docs Kit 2.1.1 strict documentation audit failed on the architecture document's existing 24 H1 headings. The master document was left unchanged.

OpenNext built the committed source in WSL with the staging origin and indexing disabled. Wrangler's dry run passed. The staging API returned 200 before deploying the web Worker. Cloudflare confirmed web version `031c3a0c-e98a-4adf-aa89-fa1f33dc0e4b` at 100% of staging traffic. API version `740435d0-2957-43fc-88c5-93b440da6d8e` stayed active. No database, bucket, secret or production changes were required.

For rollback, restore web version `cfe2f460-558a-46a4-8de3-e6568934a440` in the Cloudflare deployments for `screely-web-staging` and recheck web health, API readiness and public catalog navigation.

## Repeatable staging checks

All checks below passed signed out on the [staging site](https://screely-web-staging.screely-staging.workers.dev/). Browser coverage used Chromium at 1440 × 940 and a touch-enabled 390 × 844 mobile viewport. No physical device testing was performed.

1. Inspect the header, gallery, viewer and footer at both sizes. The document fit the viewport at 320, 375, 390, 700, 701, 768, 940, 941, 1024, 1280 and 1440 pixels. All ten app icons and 60 screenshots decoded.
2. Switch from six featured picks to all ten. Check the titles for each of the eight categories. Search for `BLUE calendar` to isolate Things 3. Try an unmatched query and reset to the featured list. Send `design ideas` to the catalog and verify the search field retains it.
3. Open the first Things 3 screenshot, go back to the sixth, advance through the first and second and close. Check keyboard arrows, Escape and restored focus on desktop, and tap the viewer controls on mobile.
4. Check the 2048 × 768 GIF by capturing distinct frames with an unchanged bounding box on both layouts. Enable reduced motion and confirm that the animation disappears and navigation remains available. Both the GIF and logo matched the supplied files byte for byte.
5. Verify the resolved homepage canonical URL and social images, noindex, robots exclusion and empty staging sitemap. The first smoke check compared raw canonical strings and rejected the equivalent root URL without a trailing slash. The complete run passed with URL normalization. Web health, API readiness, homepage, catalog, categories, tags, public collections and sign-in returned HTTP 200. Neither browser run recorded a page exception or HTTP error response.
