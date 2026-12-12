# Footer video on staging — 2026-12-13

**Created:** 2026-12-13 01:19 (Asia/Manila) · **Last updated:** 2026-12-13 01:19 (Asia/Manila)

## Rollout

[PR #8](https://github.com/crud-j/screely/pull/8) switched the animated footer to the maintainer's MP4. Both [GitHub Actions jobs](https://github.com/crud-j/screely/actions/runs/49002568016) passed on `ee015c1`. OpenNext built the committed source, the Wrangler dry run passed, and the local Worker served the original MP4, a two-byte partial response and HEAD headers. Cloudflare confirmed web version `a9fbc5e2-e3af-4623-8cdf-058f59115f05` at 100% of staging traffic.

The first MP4 rollout exposed the static asset byte-range limitation. The [range fix](2026-12-13_0114_footer-video-ranges.md) serves the same bytes through the frontend Worker. For rollback to the last GIF version, restore `e3206d9a-2d77-4d3f-9e14-b47da6769669` and recheck the homepage and web health.

## Hosted verification

- The [staging homepage](https://screely-web-staging.screely-staging.workers.dev/) passed in Chromium at 1440 × 940 and in a touch-enabled 390 × 844 viewport. With reduced motion, captures stayed identical and the page issued no video request. With motion enabled, the muted inline video played and frames changed. Switching back removed the video and restored the original still. Footer geometry stayed the same at both sizes.
- The WebP and the full response from `/footer-artwork/video` matched the repository bytes. The hosted route returned HTTP 206 with matching prefix and suffix bytes, returned the expected range headers on HEAD, and rejected an out-of-bounds range with HTTP 416.
- Web health and API readiness both returned HTTP 200. Playback was verified in Chromium. Safari's byte-range requirement was checked at the HTTP level.
- The strict Agent Docs Kit audit continues to flag the existing 24 H1 headings in the master architecture.
