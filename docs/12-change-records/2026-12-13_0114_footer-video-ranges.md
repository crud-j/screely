# Footer video byte ranges — 2026-12-13

**Created:** 2026-12-13 01:14 (Asia/Manila) · **Last updated:** 2026-12-13 01:14 (Asia/Manila)

## What changed and why

The MP4 rollout for [PR #8](https://github.com/crud-j/screely/pull/8) passed in desktop and mobile Chromium. A direct range request to the Workers Static Assets URL returned HTTP 200 and downloaded the whole MP4. Safari requires byte ranges for iOS media playback. [Cloudflare asset limitations](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/#range-requests) · [Apple media delivery requirements](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/CreatingVideoforSafarioniPhone/CreatingVideoforSafarioniPhone.html)

The frontend serves the video at `/footer-artwork/video`. The route reads the supplied file through the existing asset binding, handles single byte ranges, and supports HEAD. Range responses buffer only the fixed 1.2 MB footer file. Local Next.js redirects to its static URL. The reduced-motion fallback is the still WebP documented in the [MP4 change record](2026-12-13_0105_footer-video.md).

## How to verify

- Request `Range: bytes=0-1` from the Worker video route and expect HTTP 206, `Content-Range: bytes 0-1/1216690`, and a two-byte body.
- Check that a range starting past the end of the video returns HTTP 416. Check HEAD for the full size and `Accept-Ranges: bytes`.
- Repeat the footer browser test. With motion enabled, the video plays muted and inline. With reduced motion, the still stays visible and the browser skips the video request.

## Validation evidence

The route tests cover prefix, suffix and open-ended ranges, unsatisfiable ranges, HEAD, a stale validator and the local redirect. All nine unit tests passed. Web lint and the Next.js production build also passed.
