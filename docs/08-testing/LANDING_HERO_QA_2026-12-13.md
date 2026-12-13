# Landing hero QA — 2026-12-13

**Created:** 2026-12-13 02:20 (Asia/Manila) · **Last updated:** 2026-12-13 06:03 (Asia/Manila)

## Public home

Last touched by Codex for the [concealed zipper](../3-architecture/TDD_LANDING_ZIPPER_2026-12-13.md). Use a signed-out browser with the web production build. Run `pnpm --filter @screely/web exec playwright test home.spec.ts` and inspect the rendered frames on wide and narrow viewports. The real app rows need network access to the Apple image CDN.

- HOME-01. Load `/` and check the black header, two-line heading, angled Weather phone, Explore the library and working account and collection links.
- HOME-02. Scroll down and back up. Use How it works. The phone straightens and reveals three selectable notes. Verify enclosure proportions, then scroll to the five examples. Check lens selection, arrow keys, swipe, buttons and reversal. On mobile, adjacent screens may peek in without widening the page.
- HOME-03. Drag the silver tab right. Check that the black layer shifts and gathers around the pull while the library stays fixed. Reverse direction, cancel a swipe and release short of halfway. Fully open the library and confirm both folds, pull and hit target disappear. Click or tap the library logo to reverse. Check Escape outside search and dialogs, keyboard activation, resize and reduced motion. Confirm both scroll positions and selected filters survive.
- HOME-04. Use the slash shortcut, filter by category, reset an empty result and open and close a preview. Check the catalog query.
- HOME-05. Emulate reduced motion. Reach all three stacked frames without a pinned zoom, then opt into motion and revisit the notes. Confirm the existing animated GIF remains visible.
- HOME-06. Verify the grid, list, six-screen viewer and device bookmarks. Check reload and blocked storage. Confirm no horizontal page overflow and the inactive side is inaccessible.
- HOME-07. Check all seven scenes, including the animated folder. Save, rename and undo in the demo. The name can contain a slash without opening search. Reopen the story after using the zipper and check position and sample state.
- HOME-08. Switch creator perspectives, verify the submission route and inspect all three AllTrails screenshots. Open the library from the final scene and confirm the existing ten entries.
- HOME-09. At the end of the black introduction, verify the autumn artwork fills the viewport width and reaches the bottom behind the transparent credits. On narrow portrait phones check the attribution sits in the sky and leaves the lettering clear. Check the heading clears the header on a landscape phone. The description and both navigation columns should appear only in the khaki library. Check Back to top on the introduction.

## Results

The [concealed zipper check](../12-change-records/2026-12-13_0542_concealed-zipper.md) passed all 15 homepage scenarios on the local production build in Chromium. The run covered desktop and emulated touch input, including canceling a swipe, returning with the logo after a fast drag, switching viewport sizes and retaining library filters and scroll positions.

The [transparent credits check](../12-change-records/2026-12-13_0447_footer-credits.md) passed HOME-09 and all 13 Chromium homepage tests with the artwork behind the credit line.

The [fitted footer check](../12-change-records/2026-12-13_0438_black-footer.md) passed HOME-09 and all 13 Chromium homepage tests on 13 December 2026, including the motion preference switch and both panel footers.

Codex verified HOME-01 through HOME-08 on 13 December 2026. The production build passed all 13 Chromium homepage scenarios. See [story checks and limitations](../12-change-records/2026-12-13_0429_landing-story.md).

### Earlier zipper

Codex verified HOME-01 through HOME-06 against the local zipper implementation on 13 December 2026. Eleven Chromium homepage tests passed on the production build. See the [zipper checks and limitations](../12-change-records/2026-12-13_0348_landing-zipper.md).

### Earlier scroll transition

Codex verified HOME-01 through HOME-05 on 13 December 2026 against the local working tree in Chromium. All eight homepage scenarios passed on the production build. Additional viewport inspections, touch input and delayed script checks used the development server. See the [results and limits](../12-change-records/2026-12-13_0250_landing-hero.md).
