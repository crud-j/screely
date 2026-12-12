# Phase 2 Worker reliability — 2026-12-12

**Created:** 2026-12-12 23:09 (Asia/Manila) · **Last updated:** 2026-12-12 23:18 (Asia/Manila)

## Why

[The first staging rollout](2026-12-12_2250_staging-discovery.md) exposed CPU exhaustion and 503 responses. Building a fresh SQLAlchemy engine repeated dialect initialization for every connection. The busy check gave up after 1.275 seconds, even when one normal query sequence took longer. Readiness failed immediately on contention. PNG thumbnail generation ran a nested Python loop over every filtered byte.

## Fix and verification plan

Reuse SQLAlchemy dialect metadata with request-local Hyperdrive credentials and fresh connections. Preserve serialized synchronous driver operations and transaction-local roles. Give concurrent requests a bounded, fair wait. Place the staging API near the Tokyo database. Keep image validation in the API and move the pixel loop to a bundled JavaScript module.

Check serialization, cancellation, timeout, image filters and size boundaries locally. Run the PR checks, deploy only after CI succeeds, then exercise concurrent reads, a 640 × 360 screenshot and the [full staging workflow](../08-testing/DISCOVERY_QA_2026-12-12.md). Inspect Worker outcomes and verify cleanup. For rollback, restore API version ba2731f2-f655-4c85-9043-21f607fd6667. No schema changes are required.

## Local and baseline results

- The previous staging API returned two 503s for five concurrent GETs across apps, terms, sitemap, readiness and collections. Three identical local bursts through the updated Pywrangler Worker returned 15 of 15 HTTP 200 responses.
- Ruff checks, Mypy, 18 Python tests and three JavaScript tests passed. The tests cover queue order, cancellation, timeout recovery, all PNG predictors and the maximum pixel count. The JavaScript runs inside the Python Worker. The package lockfiles did not change.
- A browser check during a local Worker reload got an unavailable page. The next full submission run passed. The expanded Chromium regression passed again with the concurrent requests, a real 640 × 360 Chromium PNG, a 320-pixel authenticated thumbnail and a 640-pixel public original.
- Strict Agent Docs Kit 2.1.1 audit failed only on the 24 existing H1 headings in the master architecture. CI and the hosted rollout are separate release gates.
