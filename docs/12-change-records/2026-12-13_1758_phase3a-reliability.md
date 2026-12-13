# Phase 3A shared limits, read performance and Polar sandbox

**Created:** 2026-12-13 17:58 (Asia/Manila) · **Last updated:** 2026-12-13 17:58 (Asia/Manila)

- **Date:** 2026-12-13 17:58 (Asia/Manila)
- **AI tool:** Codex · GPT-6
- **Authorization:** Project owner approved the [reliability design](../3-architecture/TDD_PHASE_3A_RELIABILITY_2026-12-13.md), private shared quotas and test credentials only.
- **Type:** Fix and sandbox integration
- **Requirements:** MOD-14, SP-1 through SP-3 and the 500 ms uncached read target.
- **Files changed:** API database, dependency, catalog, sponsorship, developer and Worker modules, Wrangler environments, API and database tests, web pricing, checkout, subscriptions and payment administration, browser coverage, verification script, master heading hierarchy, design and docs index.
- **Migration:** Alembic 20261213_13 adds restricted Polar session, event and reconciliation records. Preserve order history during rollback.

## Verification

The local database was upgraded from revision 12. The first pgTAP test invoked an assertion without the test runner role. After restoring that role for assertions, `supabase test db --local` passed 221 assertions in 11 files. All 39 Python tests passed with local race fixtures. `pnpm check` passed formatting, lint, type checks, unit tests and the production web build. The general Chromium run passed 15 tests and skipped the five database journeys, which require their own run. The pinned Kit strict documentation audit passed after correcting the master heading hierarchy and the design anchor.

The first local event probe returned 120 validation errors, 10 rate limits and a successful separate read. The initial four-read p95 exceeded the target. The first combined-query run also missed the target during a reload. Some startup probes timed out. See the [QA checklist](../08-testing/PHASE_3A_QA_2026-12-13.md) for the deployment gates. Record follow-up tests in a separate entry before merging.

## Test configuration

Polar sandbox has private nonrecurring USD products at 19, 49 and 99 dollars. A signed raw webhook targets the staging API at `/api/v1/webhooks/payments/polar` for order.paid, order.refunded and checkout.expired. The scoped access token expires after 30 days. Use only sandbox credentials and test data. Keep the local Worker variables in ignored `apps/api/.dev.vars.local-db` and the staging values in Worker secrets. The product variables are POLAR_SILVER_PRODUCT, POLAR_GOLD_PRODUCT and POLAR_DIAMOND_PRODUCT. The secret variables are POLAR_SANDBOX_TOKEN and POLAR_SANDBOX_WEBHOOK_SECRET. Local sessions reconcile through the scheduled handler. A browser return does not authorize payment.

After starting the database Worker, run `node scripts/verification/phase3a.mjs local --burst` with a fresh event window. Use `staging` for the isolated test environment. The probe includes network time for 20 concurrent rounds after one warm-up and exits unsuccessfully for p95 of 500 ms or more. The optional invalid-event burst must admit 120 and throttle 10 within one minute.

For rollback, stop issuing new sessions, retain the database and Durable Object namespace, reconcile pending orders and restore compatible Workers. Production billing remains disabled.
