# Sponsorship pricing benefits · 2026-12-13

**Created:** 2026-12-13 22:04 (Asia/Manila) · **Last updated:** 2026-12-13 22:05 (Asia/Manila)

- **Date** — 2026-12-13 22:04 (Asia/Manila)
- **AI tool** — Codex (GPT-6)
- **Files changed** — `apps/web/app/pricing/page.tsx`, `apps/web/app/pricing/pricing.module.css`, `apps/web/tests/e2e/sponsorship.spec.ts`, [Phase 3B QA](../08-testing/PHASE_3B_QA_2026-12-13.md), [documentation index](../README.md) and this record.
- **Authorization** — Owner requested a clearer comparison of plan benefits while preserving Screely’s pricing design and simulated checkout.
- **Type** — Polish
- **Migration** — None
- **Requirements** — [SP-3](../3-architecture/TDD_PHASE_3A_COLD_READS_2026-12-13.md), [B1 and QA-B1](../3-architecture/TDD_PHASE_3B_2026-12-13.md)

## What changed and why

The cards showed prices and weights without explaining what sponsors receive. Each now describes a suitable campaign and lists first-page rotation, a headline, an approved screenshot, performance reporting and seven days of priority renewal. All tiers share those benefits. The [catalog draw](../../apps/api/edge/reads.mjs) uses weights to select distinct apps. For the first spot in the same draw, Gold has twice Silver’s chance and Diamond has four times Silver’s chance. The page derives these comparisons from plan data and makes no promise about views or rank.

The pricing page keeps both themes and one verified-app link. It explains the 24-hour checkout deadline, manual renewal and priority window. Prices, eligibility and payment controls are unchanged. Revert the pricing page, stylesheet and related test changes together to restore the prior presentation.

## How to verify

Run the [public pricing checks](../../apps/web/tests/e2e/sponsorship.spec.ts) from QA-B1 with a local API serving all three plans. Open Pricing from each home theme. Check USD 19, 49 and 99 per reserved month, six checked items per card, the simulated payment notice and the guest sign-in destination. Check the tablet layout in particular.

## Validation evidence

- `pnpm check` passed lint, type checks, 44 Python tests, nine Node tests, seven web tests and the production build. Three opt-in Python tests were skipped.
- With `SCREELY_API_URL=http://127.0.0.1:8787` and `SCREELY_SPONSOR_TEST=1`, `pnpm --filter @screely/web test:e2e sponsorship.spec.ts --grep "public pricing" --workers=1` passed all three Chromium tests against the production build in both themes at 390, 768 and 1440 px.
- An initial tablet preview showed price and heading overlap. Resetting the inherited grid rows fixed it. A local Chromium layout check covered 14 widths from 320 to 1920 px at two heights in both themes. All 56 combinations fit without horizontal overflow or overlapping card sections. Keyboard focus reached the verified-app link in both themes.
- In WSL, `pnpm install --offline --frozen-lockfile`, `pnpm --filter @screely/web cloudflare:build` and `pnpm verify:workers web` passed. The local OpenNext Worker returned HTTP 200 for `/health`.
- `npx --yes @ghostbyte/agent-docs-kit@2.1.1 audit documentation --strict` returned `Result: PASS` at `2026-12-13T14:04:51.970Z`. Prettier passed on all six files.
- Verification used the local pricing API, the existing workspace toolchain and the pinned Agent Docs Kit audit. No new packages, database changes, payment provider requests or deployments.
