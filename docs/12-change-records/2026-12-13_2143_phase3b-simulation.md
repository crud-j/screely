# Phase 3B · B1 simulated checkout · 2026-12-13

**Created:** 2026-12-13 21:43 (Asia/Manila) · **Last updated:** 2026-12-13 21:44 (Asia/Manila)

- **Date** — 2026-12-13 21:43 (Asia/Manila)
- **AI tool** — Codex (GPT-6)
- **Files changed** — [Implementation commit e4f7e4f](https://github.com/crud-j/screely/commit/e4f7e4f45771baad0541271d434591c467988b93) covers the sponsorship handlers, both API Workers, checkout settings, web pages, tests, inventory and Actions job. Documentation includes the approved plan, QA checklist, original review, ADR proposal, project and backend guides, documentation index, template preference and this record.
- **Authorization** — Owner approved the [Phase 3B plan](../3-architecture/TDD_PHASE_3B_2026-12-13.md), starting with B1. Simulated payments only. Live billing disabled.
- **Type** — Feature and provider isolation
- **Migration** — None. Local database and offline Alembic graph both at `20261213_13`.
- **Requirements** — B1, QA-B1, MOD-12–14, MOD-20, MOD-22 and MOD-25.

## What changed and why

Removed the hosted checkout and resume endpoint, web action and redirect, payment API client, scheduled polling and hosted refund requests. Old product IDs and tokens are excluded from the Worker RPC configuration. An existing webhook secret can verify signed historical results against the local ledger. Unrecognized or conflicting transactions need operator review. The callback cannot settle an order or contact the provider.

The API computes checkout availability for each owner using the environment switch, unexpired hold, approved creative, published verified app and visible media. It blocks simulator checkout on placements with hosted history. The existing transaction rechecks eligibility. Pausing checkout leaves display signatures, notices, order reads, existing test decisions, reconciliation and simulated refunds available. The [ADR-014 proposal](../11-decisions/ADR-014_sponsorship-payments_2026-12-13.md) records the business restriction and evaluation checklist. ADR-005 remains historical baseline pending a separate decision.

## How to verify

1. Follow the [local guide](../01-project/development.md#run-sponsorship-pricing-locally) and [QA-B1](../08-testing/PHASE_3B_QA_2026-12-13.md). Use local Supabase, a synthetic owner, unrelated developer, moderator and separate administrator. No provider credentials or external test recipient are required.
2. Run the [read-only inventory](../../scripts/verification/payment-inventory.sql). Run the database job's tests with `SCREELY_PAYMENT_TEST=1` and `SCREELY_RACE_TEST=1` against the local cluster. The historical fixture uses SQL inside a rolled-back transaction. Unresolved sessions and pending refunds must block. Replay, simulator decisions and refund actions must leave historical facts intact.
3. Run the workspace checks, named browser suite and Worker checks. Compare prices, weights, checkout availability, signed display and refund results. Repeat the inventory after cleanup.

## Validation evidence

Local checks on 2026-12-13, starting at 13:25 UTC, against `ccd63b2` plus the changes in `e4f7e4f`.

- Inventory before and after the run returned `[]`, exit 0. The fixture detected an unresolved hosted checkout and an unconfirmed refund, then verified the clear state after rollback. No hosted environment was queried.
- `pnpm check` passed. The workspace run had 44 Python passes and three opt-in skips, nine Node tests and seven Vitest tests. With both local fixture flags enabled, **47 Python tests passed**, including the booking races and payment boundary. The test harness intercepted Worker fetch with dummy legacy settings and observed zero payment-provider requests. The first scheduler mock incorrectly returned a coroutine. Replacing it with a synchronous database double fixed that test. The Supabase CLI used a temporary local profile after the default profile failed to load.
- `supabase test db --local` passed 221 assertions in 11 files. `pnpm peers check`, `pnpm --filter @screely/api migrations:check`, `pnpm audit --audit-level high` and `uv audit --locked --project apps/api` passed. No dependency or lockfile changes.
- All seven named Supabase-backed Chromium tests passed. Both pricing themes passed at 390 and 1440 pixels. The Gold journey covered review, decline, retry, payment confirmation, local notice capture, signed display, reporting and full simulated refund.
- `pnpm test:e2e` passed 15 standalone browser tests. Its seven opt-in skips were covered by the database run above. Default timeouts unchanged.
- Both `cloudflare:build` commands passed. Pywrangler and Wrangler used dry runs. OpenNext used a Linux filesystem copy of the tracked web sources and the frozen lockfile in WSL. `pnpm verify:workers web` returned 200. `pnpm verify:workers api` returned 200 on both health routes and the expected 503 on unbound readiness. Cold startup took multiple attempts under workstation load, with one initial health request logged at 64 seconds. The existing local database-bound Worker returned 200 on readiness. No performance claim.
- `npx --yes @ghostbyte/agent-docs-kit@2.1.1 audit documentation --strict` initially flagged the QA fragment in ADR-014. Linking the checklist directly fixed it. The rerun returned **PASS** at 21:42 Manila time. The audit checks structure only.

## Rollback and dependencies

Pause new simulated checkout without removing the signing key. Preserve scheduled processing, queues, limiter state and ledgers. Restore only compatible Workers that keep hosted traffic disabled or fix forward. Run the inventory and repeat QA-B1 before reopening. No schema rollback.

Local dependencies were Supabase, Docker, Chromium, Pywrangler, Wrangler and OpenNext. [Last recorded staging versions](2026-12-13_2002_phase3a-release.md) are historical evidence. There was no deployment, staging inventory, secret change, provider trial or live billing. GitHub Actions on the draft and owner review of the ADR remain separate from this local verification. B2–B7 and separately authorized staging rehearsal remain outstanding.
