# Reduced-motion footer artwork — 2026-12-13

**Created:** 2026-12-13 00:48 (Asia/Manila) · **Last updated:** 2026-12-13 00:48 (Asia/Manila)

- **Date** 2026-12-13 00:48 (Asia/Manila)
- **AI tool** Codex
- **Files changed** Landing page styles, public footer artwork, homepage browser tests and documentation index
- **Authorization** The maintainer requested static footer artwork when reduced motion is enabled.
- **Type** Fix
- **Migration** None
- **Requirements** Accessibility and responsiveness in section 15 of the [master architecture](../3-architecture/MASTER-ENTERPRISE-ARCHITECTURE.md)

Permanent record. A correction belongs in a new record that links here.

## What changed and why

The reduced-motion media query hid the entire footer illustration. It now swaps the GIF for a single 2048 × 768 WebP frame from the supplied artwork, using the existing footer dimensions and link placement. The still is 210,266 bytes. CSS selects the artwork from the browser's motion preference.

## How to verify

1. Open the homepage with reduced motion enabled. Scroll to the footer. The artwork and links should be visible, and the artwork should stay still.
2. Switch the browser to no motion preference. The animation should resume with the same artwork dimensions.
3. Run `pnpm --filter @screely/web exec playwright test home.spec.ts` after a web production build. The regression check verifies that a fresh reduced-motion visit loads the WebP without requesting the GIF and that switching the preference loads the GIF.

## Validation evidence

- Web lint, three Vitest tests, the Next.js production build and all four homepage Playwright tests passed.
- Chromium production previews at 1440 and 390 pixels showed identical footer dimensions across the two motion modes. Successive still captures matched and successive animated captures changed.
- The WSL OpenNext build packaged both images byte for byte. The local Worker returned HTTP 200 from `/health`.
- The Agent Docs Kit 2.1.1 strict audit flagged the existing 24 H1 headings in the master architecture.
