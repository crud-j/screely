# Phase 3A reliability and Polar sandbox

**Created:** 2026-12-13 17:20 (Asia/Manila) · **Last updated:** 2026-12-13 17:20 (Asia/Manila)

**Accepted** as an extension to the [Phase 3A plan](TDD_PHASE_3A_2026-12-13.md). The release gate covers MOD-14, sponsorship access, reliability and the [architecture performance target](MASTER-ENTERPRISE-ARCHITECTURE.md#15-non-functional-requirements).

## Current behavior and goals

The Python Worker serializes pg8000 transactions. Public and private reads compete for that queue. The [previous staging probe](../12-change-records/2026-12-13_1558_burst-limit-verification.md) exceeded 500 ms and did not demonstrate a shared limit. Use a shorter database path for public reads and eliminate redundant work. Always query the database for readiness and current card eligibility. Keep actor, payment and display data out of shared caches.

## Implementation and access

1. Keep FastAPI as the API. Bound each sponsored read and event stream independently at 120 per rolling minute per keyed visitor digest, and sensitive writes at 30 per authenticated actor. Use private SQLite-backed Cloudflare Durable Objects, one per budget and subject, with atomic admission and bounded expiry. Respond with 429 and Retry-After on exhaustion. Fail closed if the binding fails. Per-instance counters cannot coordinate a burst.
2. Keep the simulator for isolated regression tests. Add opt-in Polar sandbox hosted checkout for a verified owner's approved and reserved term. Map Silver, Gold and Diamond to single-term USD sandbox products at 19, 49 and 99 dollars. Each renewal requires a new reservation and payment. Automatic provider renewals could charge without inventory.
3. Keep token and signing secret in Worker secrets or ignored local configuration. Correlate provider checkout and order IDs to the locked quote and attempt. Verify signed raw events, timestamp, environment, product, payment and amount. Only trusted server confirmation can grant entitlement. Reject mismatches and deduplicate repeats. Preserve evidence on delayed or failed payments and reconcile with the provider. Full refunds must release inventory. Keep the existing cancellation and retry rules.

## Rollout and rollback

Apply additive Alembic changes first, then deploy the API with its private namespace and the frontend to staging. Keep live payment processing disabled. If a check fails, stop new provider sessions, preserve pending event records, reconcile outstanding orders and restore the prior compatible Workers. Retain the namespace and database history. Do not withdraw access needed for reconciliation.

## Acceptance

Run the [QA checklist](../08-testing/PHASE_3A_QA_2026-12-13.md), all default-timeout tests, a mixed four-request benchmark on localhost and staging, and a bounded burst with separate budgets. Check all three displayed prices, an authenticated sandbox checkout, webhook replay, invalid signatures, refund and delayed confirmation. Record failures and p95 including network time. Merge only after the release checks pass.

## Decision

The project owner approved the private shared limiter, test products, scoped sandbox credentials and a signed staging webhook on December 13. Live billing remains disabled.
