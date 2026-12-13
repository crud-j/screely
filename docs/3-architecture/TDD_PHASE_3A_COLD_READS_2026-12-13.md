# Phase 3A cold reads and pricing visibility

**Created:** 2026-12-13 19:24 (Asia/Manila) · **Last updated:** 2026-12-13 19:24 (Asia/Manila)

Approved on December 13 for local and staging verification. This is an extension of the [reliability design](TDD_PHASE_3A_RELIABILITY_2026-12-13.md) for SP-2 and SP-3. The [last rehearsal](../12-change-records/2026-12-13_1910_phase3a-verification.md) found intermittent latency after FastAPI route preparation. The [Python snapshot](https://developers.cloudflare.com/workers/languages/python/how-python-workers-work/) still needs to load before dispatch.

## Plan and boundaries

1. Keep one API, hostname and database. Put a small JavaScript Worker entrypoint on the existing API serving only the four fixed, uncached public GETs for readiness, default catalog, plans and sponsored cards. Use node-postgres through Hyperdrive and the existing restricted reader role. Preserve weighted rotation, signed references and the shared rolling limits. No schema changes or static responses.
2. Bind the FastAPI monolith privately through a Cloudflare [service binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/). Keep all filtered searches, private workflows, writes, scheduled jobs, queue processing and webhook verification in Python. Keep secrets in Worker configuration and pass only required configuration on the private binding, never in HTTP headers, URLs or logs. Keep all existing staging callback URLs and sandbox restrictions.
3. Expose Pricing in both landing headers, match the black and light library palettes, and read all three amounts and weights from the existing plans endpoint. Preserve the owner journey and explain the checkout window and sandbox status.

## Verification and rollback

Run parity and failure tests, the [QA checklist](../08-testing/PHASE_3A_QA_2026-12-13.md), and both Worker builds. Include first hits in the 500 ms p95 gate and record first requests, repeat samples after idle and check independent limits. Check both themes on desktop and mobile. Deploy the private binding before switching the public entrypoint in staging. Roll back the public Worker to the last Python version, preserving the limiter namespace, queues, secrets and database. Restore the previous web version if needed. Stop before merging if performance or Actions fails.
