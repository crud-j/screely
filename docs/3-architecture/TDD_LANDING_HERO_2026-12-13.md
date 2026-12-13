# Screely landing hero — 2026-12-13

**Created:** 2026-12-13 02:20 (Asia/Manila) · **Last updated:** 2026-12-13 02:50 (Asia/Manila)

**Status** Implemented locally. See the [verification record](../12-change-records/2026-12-13_0250_landing-hero.md).

## Scope and decision

On 13 December the maintainer chose the two Alpine Weather frames and the accompanying scroll sequence. The added requirement is a transition into the autumn footer palette halfway through the page. This changes the public homepage under sections 4, 5.12 and 15 of the [master architecture](MASTER-ENTERPRISE-ARCHITECTURE.md). It replaces the short autumn banner. The existing editorial gallery, published catalog, sign-in and footer keep their responsibilities.

## Design

1. Render the navigation and copy on black. Place the search beside the angled weather phone on desktop and above it on small screens.
2. Follow native scroll with Framer Motion. Fade the copy, move the phone upright to the center, fan out four more screens, then reveal the caption and navigation. Reverse the sequence on upward scroll. Use the approved concept artwork as local illustrations, separate from real gallery listings.
3. Keep both hero frames black. Shift the gallery to warm cream around the page midpoint, including when the result count changes. Preserve contrast and the supplied animated footer.
4. Keep a direct path to results from search and Discover. Provide keyboard and touch controls. Under reduced motion, skip the pinned movement and keep the content accessible.

## Boundaries and delivery

The page reads the existing session for the account link. Search stays local with an optional catalog query. No new personal data, storage, migrations, API routes or authorization changes. If artwork fails, headings, links and search remain usable. A full-page video would lose the reversible interactions and native controls.

Verify the local Next.js and OpenNext builds and run the [homepage checks](../08-testing/LANDING_HERO_QA_2026-12-13.md) before release. A rollback restores the prior landing components, styles, tests and dependency manifests together, leaving the independent GIF change in place. No open product decisions.

## Built behavior

Small screens show the active design with adjacent previews. Reduced motion presents two stationary sections with an optional motion control. The gallery tracks its own height so the color change can complete even when search leaves just one result. The hero stays black throughout.
