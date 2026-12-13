# Transparent introduction credits — 2026-12-13

**Created:** 2026-12-13 04:47 (Asia/Manila) · **Last updated:** 2026-12-13 04:49 (Asia/Manila)

## Scope

The owner requested removal of the black strip behind the credit line. The [last scene](../../apps/web/app/_landing/chapters.module.css) extends to the bottom of the viewport. The [introduction credits](../../apps/web/app/_landing/landing.module.css) sit directly over the animation with a transparent background and text shadow. On narrow portrait phones the attribution moves to the sky to keep the stone lettering clear. Copyright and Back to top stay at the lower edge. The khaki panel and existing GIFs stay unchanged.

## Verification

Use [HOME-09](../08-testing/LANDING_HERO_QA_2026-12-13.md) and the [homepage tests](../../apps/web/tests/e2e/home.spec.ts) to check the transparent background, bottom alignment, Back to top and both motion preferences.

The production Next.js build, targeted ESLint check and all 13 homepage tests passed. Chromium verified the transparent background and bottom alignment at 1440 and 390 pixels. Visual checks included a 320-pixel phone, landscape, tablet and wide desktop layouts. Phone checks used emulation.

The strict check `npx --yes @ghostbyte/agent-docs-kit@2.1.1 audit documentation --strict` failed solely on the existing 24 top-level headings in the [master architecture](../3-architecture/MASTER-ENTERPRISE-ARCHITECTURE.md), which remains unchanged.

The synchronized WSL OpenNext build and `pnpm verify:workers web` passed. The local Worker returned HTTP 200 for health and served the expected footer markup and both unmodified GIFs. No staging deployment was made.

## Rollback

Restore the [previous footer spacing](2026-12-13_0438_black-footer.md) and its matching layout assertions. No new assets, packages, database changes or external services are required.
