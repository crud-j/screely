# Landing page zipper — 2026-12-13

**Created:** 2026-12-13 03:27 (Asia/Manila) · **Last updated:** 2026-12-13 06:03 (Asia/Manila)

**Status** Approved and implemented locally on 13 December. See the [concealed zipper checks](../12-change-records/2026-12-13_0542_concealed-zipper.md) and [original verification record](../12-change-records/2026-12-13_0348_landing-zipper.md).

## Purpose

The approved before and after mockups give visitors control of the transition from the black introduction to the khaki screen library. This supersedes the midpoint color change in the [hero design](TDD_LANDING_HERO_2026-12-13.md). The [architecture](MASTER-ENTERPRISE-ARCHITECTURE.md) still governs discovery, accessibility, collections and account access.

## Interaction and implementation

1. Keep the Alpine Weather introduction and scroll sequence. Browse screens, Discover and the zipper open the library. How it works leads into the examples. Keep links to the catalog, submissions, collections and account.
2. Reveal a stationary library from the left using a Framer Motion value shared by the clip and metal pull. Keep both vertical scroll positions. Capture a single pointer on the pull. Release to the nearer edge, restore the prior side on cancellation and offer tap and keyboard alternatives. Respect reduced motion and exclude the inactive panel from focus.
3. Start with all ten editorial apps. Show three preview screens per group on the grid, all six in list view and full sequences in the accessible viewer. Keep search, filters, store links and keyboard access. Use one column on phones.

## Concealed zipper revision

The owner approved the three concealed zipper mockups on 13 December. They replace the exposed vertical teeth and the persistent right pull in the original design.

1. A small silver tab sits at the tip of a khaki opening on the left. Keep it reachable throughout the black introduction.
2. One Framer Motion value drives the pull, curved opening and moving black surface. The cloth gathers around the tip as it moves in either direction. Keep the library stationary. Measure the available space on resize and preserve native scrolling outside the pull.
3. Retract both folds beyond the viewport and hide the entire control when the library opens. The library logo reverses the reveal. Preserve both scroll positions, search, filters and the keyboard alternative. Reduced motion skips automatic travel.

## Data and failure handling

The server passes the existing signed-in flag. Editorial entries have store URLs and no catalog IDs. Label their bookmarks as device-local, store only known store URLs, and keep an in-memory selection if storage is unavailable. Catalog favorites and collections retain their existing account routes and permissions. Image failures must leave titles, links and controls available. No API, schema, dependency or infrastructure change.

## Delivery

Verify the [homepage cases](../08-testing/LANDING_HERO_QA_2026-12-13.md), Next.js production build and OpenNext Worker locally. Revert the landing components, homepage, styles and corresponding tests together to restore the previous scroll transition. No database rollback is needed.
