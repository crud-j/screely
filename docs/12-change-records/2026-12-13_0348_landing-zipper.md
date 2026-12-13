# Landing page zipper and screen library — 2026-12-13

**Created:** 2026-12-13 03:48 (Asia/Manila) · **Last updated:** 2026-12-13 03:48 (Asia/Manila)

## Scope

The maintainer approved the two [zipper mockups and interaction design](../3-architecture/TDD_LANDING_ZIPPER_2026-12-13.md). On the [homepage](../../apps/web/app/page.tsx), a manual reveal replaces the automatic midpoint color transition. Both panels retain their vertical positions as the [zipper](../../apps/web/app/_landing/zipper.tsx) moves. Only the active panel participates in keyboard navigation. The existing Framer Motion installation handles the shared position, spring and scroll effects.

The black introduction keeps the phone showcase and adds links explaining discovery, bookmarks and collections. The khaki [library](../../apps/web/app/_landing/gallery.tsx) displays ten editorial apps using their existing App Store images. The first three groups and Headspace preview order follow the mockups. Smaller layouts use a category selector and fewer columns. Search, list view, store links and the six-screen viewer remain available.

Bookmarks use the browser key `screely.library.bookmarks` for known store URLs. Blocked writes use temporary tab state. This is separate from account favorites and collections. No new packages, API endpoints, database changes, credentials or hosted resources were needed.

## Verification

Follow the [development guide](../01-project/development.md) and [HOME-01 through HOME-06](../08-testing/LANDING_HERO_QA_2026-12-13.md).

- Web lint, TypeScript checking, three Vitest tests and the Next.js production build passed. The final Playwright run passed all eleven [homepage tests](../../apps/web/tests/e2e/home.spec.ts). The three integration tests for catalog fixtures, identity and submissions skipped because their backend flags were off.
- Early checks found a mobile positioning conflict, both headings exposed to role queries and a pull that could overshoot on a fast swipe. Separate offsets, explicit inactive panel semantics and zero initial spring velocity resolved them. Rechecked touch cancellation and both drag directions four times. Reviewed the two endpoints and intermediate reveal in Chromium. At 320, 390 and 1824 pixels, neither panel exceeded the viewport width.
- In a synchronized WSL verification copy, the OpenNext build and `pnpm verify:workers web` passed. The local Worker returned HTTP 200 for health, rendered both panel headings and the control, and served the two supplied GIFs and close-up WebP byte-for-byte. The external gallery still depends on the Apple image CDN.
- `npx --yes @ghostbyte/agent-docs-kit@2.1.1 audit documentation --strict` failed only on the existing 24 top-level headings in the [master architecture](../3-architecture/MASTER-ENTERPRISE-ARCHITECTURE.md). The baseline document was unchanged.

Checks used desktop Chromium and emulated touch devices. No physical handset, Safari, hosted CI or staging checks were performed. Rollback restores the previous landing components, styles, gallery configuration and tests. The browser key can remain unused.
