# Sponsored-event validation and staging burst check

**Created:** 2026-12-13 15:58 (Asia/Manila) · **Last updated:** 2026-12-13 15:58 (Asia/Manila)

- **Date:** 2026-12-13 15:58 (Asia/Manila)
- **AI tool:** Codex · GPT-6
- **Files changed:** `docs/README.md`, this record. The API validation-order fix is in `apps/api/src/modules/sponsorships/rotation.py` at commit `06859a3`.
- **Authorization:** Continue the approved Phase 3A staging rehearsal; use staging only.
- **Type:** Fix
- **Migration:** None
- **Requirements:** Reliability; avoid opening Hyperdrive for invalid sponsored-event references.

Permanent record: never edit or delete it. A correction is a new record that links here.

## What changed and why

The earlier Phase 3A rehearsal found repeated invalid sponsored-event submissions returning HTTP 503 while the handler acquired a Hyperdrive connection before validating the signed display reference. The handler now validates and authenticates the reference before opening the database connection. Invalid requests stop at validation and cannot consume a Hyperdrive connection.

A bounded per-isolate burst guard was trialed in commit `01b145e`, then removed in `0b6ca35` after staging showed it did not enforce a 429 for requests spread across Worker instances. The existing Cloudflare rate-limit bindings remain configured at 30 private writes and 120 sponsored requests per 60 seconds. Cloudflare documents these counters as approximate, per-location and eventually consistent. A strict shared ceiling would require a coordinated Durable Object limiter; that additional stateful infrastructure is not included in the approved Phase 3A design and remains a separate design decision. [Cloudflare rate-limit accuracy](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) · [Durable Objects for strict limits](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/#strict-limits)

The staging deployment contains no production resources. No migration, secret, customer record or product flow was changed in this follow-up.

## How to verify

1. Open `https://screely-api-staging.screely-staging.workers.dev/health/ready`; expect HTTP 200 and `{"status":"ok"}` through Hyperdrive.
2. Request `/api/v1/apps`, `/api/v1/pricing-plans` and `/api/v1/sponsored-apps`; expect HTTP 200.
3. Submit 180 POST requests to `/api/v1/sponsored-apps/events` with a syntactically valid body containing an invalid signed reference; expect HTTP 422 for each and no HTTP 503.
4. For any strict cross-instance rate-limit requirement, design and test a Durable Object limiter before changing the approved infrastructure plan.

## Validation evidence

- `uv run --locked ruff check .` — passed.
- `uv run --locked mypy` — passed, no issues in 61 source files.
- `uv run --locked pytest -q` — 33 passed, 2 skipped.
- `uv run --locked pywrangler deploy --env staging --dry-run` — passed; listed the staging Hyperdrive, R2, queue and both rate-limit bindings.
- GitHub Actions [run 49084006966](https://github.com/crud-j/screely/actions/runs/49084006966) for commit `0b6ca35` — both `workspace` and `database` jobs passed, including the full local Supabase browser journey.
- Deployed API Worker version `1abe6d41-f516-4edc-ac19-8fe38fa21654` to `screely-api-staging` after CI passed. HTTP checks for readiness, apps, pricing plans and sponsored apps returned 200.
- Staging invalid-event burst — 180/180 returned HTTP 422; 0 returned HTTP 429 or HTTP 503. The request is rejected before Hyperdrive access. A preceding 150-request probe against the temporary per-isolate guard also received 150/150 HTTP 422, which is why that guard was removed.
- `npx.cmd --yes @ghostbyte/agent-docs-kit@2.1.1 audit documentation --strict` — failed only the existing `single-h1` check for `docs/3-architecture/MASTER-ENTERPRISE-ARCHITECTURE.md` (24 H1 headings); the Kit configuration, required documents and Codex agent pointer passed.

## Remaining gaps

- Staging did not return 429 during these bursts. Native Cloudflare rate-limit bindings are approximate. The staging probe validates the database-protection fix for invalid references, not a strict request quota.
- A previous concurrent staging sample recorded HTTP 200 for 20/20 reads but p95 latency of 441 ms for `/apps`, 1,081 ms for `/sponsored-apps`, 1,137 ms for `/pricing-plans` and 1,601 ms for `/health/ready`, exceeding the architecture's 500 ms target for three endpoints. This follow-up did not repeat a controlled concurrency benchmark.
- The strict documentation audit issue remains in the existing architecture baseline; that file was not edited.
- PR #17 remains a draft in the Phase 3A stack. No Phase 3A PR was merged by this verification.
