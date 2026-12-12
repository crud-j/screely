# Reduced-motion footer on staging — 2026-12-13

**Created:** 2026-12-13 00:57 (Asia/Manila) · **Last updated:** 2026-12-13 00:57 (Asia/Manila)

## Rollout

The maintainer requested a staging rollout of [PR #8](https://github.com/crud-j/screely/pull/8). Both [GitHub Actions jobs](https://github.com/crud-j/screely/actions/runs/49000248140) passed on commit `2e562bb`. The staging OpenNext bundle came from that commit, and Wrangler's dry run confirmed the assets and API binding before deployment. Cloudflare reported web version `e3206d9a-2d77-4d3f-9e14-b47da6769669` serving 100% of staging traffic.

To roll back, restore web version `031c3a0c-e98a-4adf-aa89-fa1f33dc0e4b` in Cloudflare and check web health and API readiness.

## Verification

Open the [staging homepage](https://screely-web-staging.screely-staging.workers.dev/) in a new Chromium context for each motion setting. Scroll to the footer and compare multiple captures of the artwork at 587 ms intervals. The hosted checks passed at 1440 × 940 and 390 × 844.

- With reduced motion enabled, the browser requested the still WebP. All captures stayed identical. The GIF was not requested.
- With motion enabled, the browser requested the original GIF. The captures showed motion. The WebP was not requested.
- Footer artwork dimensions matched across the two settings at each width, and the Browse apps link remained visible.
- Both assets matched the repository bytes. Web health and API readiness returned HTTP 200. The first WebP request immediately after deployment returned 404. The following direct request and the full browser run received HTTP 200.

See the [implementation record](2026-12-13_0048_reduced-motion-footer.md) for the local checks and the existing strict documentation audit finding.
