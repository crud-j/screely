# Phase 3A tax handling and staging checks

**Created:** 2026-12-13 18:28 (Asia/Manila) · **Last updated:** 2026-12-13 18:28 (Asia/Manila)

- **Date:** 2026-12-13 18:28 (Asia/Manila)
- **AI tool:** Codex · GPT-6
- **Authorization:** Approved [reliability design](../3-architecture/TDD_PHASE_3A_RELIABILITY_2026-12-13.md) and staging only.
- **Type:** Fix
- **Requirements:** SP-2 and SP-3, exact sandbox quotes, uncached public read latency.
- **Files changed:** `apps/api/src/modules/sponsorships/polar.py`, `apps/api/tests/test_polar.py`, `apps/api/wrangler.toml`, this record and the documentation index.
- **Migration:** No additional migration. Verified Alembic revision 20261213_13 on staging.

## Findings

The hosted Silver checkout included 204 cents of sales tax in the 1,900 cent booked price. The original check against the net amount would reject a valid payment. The Worker now verifies the order against its checkout and tax treatment before settlement. Full refunds use the refundable principal and require confirmation of the entire tax refund. The [Polar order fields](https://polar.sh/docs/api-reference/orders/get) and [checkout fields](https://polar.sh/docs/api-reference/checkouts/get-session) distinguish these amounts. No live billing.

## Verification and rollback

The [previous change](2026-12-13_1758_phase3a-reliability.md) passed both jobs in [run 49095691023](https://github.com/crud-j/screely/actions/runs/49095691023). All five local Supabase browser journeys passed with the repository defaults. Local signed callbacks rejected a bad signature and an incorrect price, deduplicated a replay and released the refunded placement. The hosted checkout returned the same session on retry. Its first payment attempt failed. A browser redirect alone cannot prove payment.

The initial API version was `c46b0064-56d7-474d-b204-5d011187e16c` and the web version was `95e37091-12b9-4b0c-903d-16bdfdd24dc3`. The staging web Worker rendered all three plans. Localhost initially returned an unavailable message under load and rendered all prices on recheck. Local p95 in milliseconds for readiness, catalog, plans and sponsored cards was 401, 405, 414 and 433 in isolation, then 713, 757, 781 and 781 under load. Both environments admitted 120 invalid events, throttled ten and allowed a separate read.

Tokyo placement exceeded 500 ms p95 even across 60 rounds. The no-database liveness check also had outliers. A default edge trial improved the warmed four-read results to 260, 297, 464 and 565 ms. The last endpoint still missed the target. This change selects default placement for further verification. Run `node scripts/verification/phase3a.mjs staging --burst` with a fresh event window. Retain the failures when evaluating cold and warm results.

Ruff, mypy, all 41 Python tests including both local races and tax modes, and 221 pgTAP checks passed on the fix. Run the [QA checklist](../08-testing/PHASE_3A_QA_2026-12-13.md) before any merge. To reverse placement alone restore the staging region setting for Tokyo. Preserve the payment ledger, pending reconciliation, shared counters and all existing secrets during recovery.
