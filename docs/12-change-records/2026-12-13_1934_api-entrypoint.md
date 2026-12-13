# Cold reads and pricing implementation

**Created:** 2026-12-13 19:34 (Asia/Manila) · **Last updated:** 2026-12-13 19:34 (Asia/Manila)

Codex (GPT-6) implemented the project owner's [approved design and rollback](../3-architecture/TDD_PHASE_3A_COLD_READS_2026-12-13.md) for SP-2 and SP-3 on PR #17. Public reads previously loaded all Python dependencies and both landing menus omitted pricing.

## Changes

- The API now runs a small JavaScript entrypoint and a private Python RPC binding in the same workspace. The API package and pnpm lock add pg 8.23.1. The public Worker retains its secret names, queue consumer, schedule and existing SQLite namespace. The Python Worker binds the same namespace for writes and events. No migration, new database role, production environment or live checkout.
- Both landing menus link to the matching pricing theme. The existing public plans API supplies USD prices and rotation weights. The landing font, pricing page and browser tests cover both themes.
- Updated the [development guide](../01-project/development.md), [deployment order](../../infrastructure/cloudflare/backend/README.md), Worker smoke test, verification script and documentation index.

## How to verify

Run the [QA checklist](../08-testing/PHASE_3A_QA_2026-12-13.md). Verify that both menus reach all three plans at 390 and 1440 pixels, the guest action reaches sign-in, a signed display is accepted by Python, and expired credentials or missing limits fail closed. Run the four public GETs in parallel for 20 and 60 rounds. The nearest-rank p95 includes the first request and response body. Check a separate event burst after 60 seconds. Stop the release on failed checks.

## Initial checks

The Next.js production build, two Worker dry runs, seven Node tests and strict Agent Docs Kit 2.1.1 audit passed locally. The scheduled handler returned 200. A local request sent during Wrangler startup took about 40 seconds. Under heavy paging the initial 20 and 60 round p95s exceeded the budget. After stopping the development compiler, a 20-round run measured 139, 234, 229 and 244 ms for readiness, catalog, plans and sponsored cards. These are development measurements. Require separate release checks on the candidate commit.
