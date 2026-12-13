# Concealed landing zipper — 2026-12-13

**Created:** 2026-12-13 05:42 (Asia/Manila) · **Last updated:** 2026-12-13 06:10 (Asia/Manila)

- **Date:** 2026-12-13 05:42 (Asia/Manila)
- **AI tool:** Codex (GPT-6)
- **Files changed:** Landing components and styles, homepage tests, zipper design, homepage QA and documentation index.
- **Authorization:** The owner requested implementation of the three approved frames, including bunching and reversal.
- **Type:** Polish
- **Migration:** None
- **Requirements:** Master architecture section 15, accessibility and responsive presentation.

## What changed and why

The [concealed zipper](../3-architecture/TDD_LANDING_ZIPPER_2026-12-13.md) reveals the stationary library through two moving folds. The [seam geometry](../../apps/web/app/_landing/seam.ts) drives the library clip, shadow and two pleats. The [landing control](../../apps/web/app/_landing/zipper.tsx) uses Framer Motion to shift the black introduction, release the folds and hide the pull completely. The library logo stays reachable down to the footer and reverses the motion. Reduced motion skips the automatic travel.

The two panels keep their scroll position and the library keeps its filters. No dependency, API, database or hosted infrastructure changes were needed.

## How to verify

Run the [homepage checks](../08-testing/LANDING_HERO_QA_2026-12-13.md) with desktop and touch input. Inspect the opening, partial drag, full reveal and logo return. Check interruption, resize and reduced motion.

## Validation evidence

- Web type checking, lint with zero warnings and Prettier checks passed. All seven web unit tests passed, including four [seam cases](../../apps/web/tests/unit/seam.test.ts).
- The Next.js production build passed. All 15 [Chromium homepage tests](../../apps/web/tests/e2e/home.spec.ts) passed on the final build, including direct links, touch cancellation, logo return, keyboard access, resize, reduced motion and scroll restoration.
- Inspected the opening at 320 × 568 and 667 × 375 and the full sequence at 390 × 844 and 1440 × 900. At both larger sizes, comparing the initial and returned frames found zero differing RGB pixels. The fully opened desktop frame differed from the approved image at 20,788 of 1,296,000 pixels in the gallery area. The header and filters matched. The two moving folds and shadows are rendered procedurally.
- The synchronized WSL copy passed `pnpm --filter @screely/web cloudflare:build` and `pnpm verify:workers web`. Local Wrangler returned HTTP 200 for the homepage and health route. The homepage contained the concealed pull and fold. Both theme icons, the favicon and the social image matched the local files byte for byte.
- Early testing exposed a stale clip on resize, a missed click after a fast touch swipe and a scroll reset on logo activation. The clip now follows the measured seam. The logo accepts touch taps directly, and the scrolling offset applies only to controls below the header. The viewport assertion allows subpixel rounding. Direct links resolve after measurement to avoid a synchronous React state update during setup.
- `npx --yes @ghostbyte/agent-docs-kit@2.1.1 audit documentation --strict` failed only on the existing 24 top-level headings in the [master architecture](../3-architecture/MASTER-ENTERPRISE-ARCHITECTURE.md). That document was unchanged.

## Scope and rollback

Browser checks use desktop Chromium and touch emulation. Physical phones, Safari, hosted CI and staging were outside this local check. The library uses the existing Apple image CDN. Restore the previous landing components, styles and matching tests together to revert the interaction. No data rollback is needed.
