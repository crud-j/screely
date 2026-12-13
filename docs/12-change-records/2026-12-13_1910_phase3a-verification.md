# Phase 3A deployment and performance results

**Created:** 2026-12-13 19:10 (Asia/Manila) · **Last updated:** 2026-12-13 19:10 (Asia/Manila)

- **Date:** 2026-12-13 19:10 (Asia/Manila)
- **AI tool:** Codex · GPT-6
- **Type:** Verification and developer instructions
- **Authorization:** Approved [reliability design](../3-architecture/TDD_PHASE_3A_RELIABILITY_2026-12-13.md). No live billing or production rollout.
- **Requirements:** SP-2 and SP-3. See the [QA checklist](../08-testing/PHASE_3A_QA_2026-12-13.md).
- **Files changed:** `.env.example`, [local development](../01-project/development.md), documentation index and this record.
- **Migration:** None beyond the verified staging revision 20261213_13.

## Runtime verification

The [route preparation change](2026-12-13_1858_phase3a-routing.md) at `3c0df14` passed [both Actions jobs](https://github.com/crud-j/screely/actions/runs/49101234264) with unchanged timeouts, including the new performance gate and seven database-backed Chromium checks. The strict Agent Docs Kit 2.1.1 audit passed. Staging API version `76a33833-ea2f-4867-9696-db5dbc656782` uses the default edge placement and private shared limits. No frontend changes since OpenNext version `95e37091-12b9-4b0c-903d-16bdfdd24dc3`. The previous compatible API for rollback is `c8cf9728-3586-4b00-b642-0d80ecc5baa7`. Preserve the database, reconciliation and quotas on rollback.

The [hosted Silver payment, replay and full refund](2026-12-13_1853_phase3a-staging.md) passed before the routing change. After deployment, pricing, horizontal fit and guest sign-in checks passed at 390 and 1440 pixels on localhost and staging. Both web health endpoints returned 200. Staging returned 401 for anonymous claims and subscriptions and 403 for an unsigned Polar callback. The public catalog matched its [archived fixture baseline](2026-12-12_2121_staging-public-catalog.md). The scoped cleanup succeeded and its temporary local credentials were removed. A later private inventory query returned 403 and neither CLI profile listed the project. No renewed SQL count is claimed.

## Latency and quotas

The [developer guide](../01-project/development.md#run-sponsorship-pricing-locally) gives the repeatable commands. Each round has four simultaneous public reads after one warm-up. For the longer diagnostic the same workload used 60 rounds and the 57th ordered value. All p95 times below include network and response body in milliseconds. Both final invalid-event burst probes admitted 120, throttled ten and allowed a separate read. A latency failure still fails the command.

| Run                            | Ready | Apps | Plans | Sponsored |
| ------------------------------ | ----: | ---: | ----: | --------: |
| Actions, 20                    |   273 |  280 |   280 |       327 |
| Local first 20                 |   582 |  630 |   665 |       690 |
| Local next 20                  |   373 |  383 |   398 |       418 |
| Local first 60                 |   417 |  501 |   516 |       518 |
| Local final 20                 |   213 |  234 |   236 |       271 |
| Local final 60                 |   214 |  224 |   247 |       267 |
| Staging after deploy, 20       |  1300 | 1085 |  1748 |      1932 |
| Staging next 60                |   199 |  234 |   212 |       361 |
| Staging next 20                |   176 | 1214 |   240 |       353 |
| Staging consecutive 20, first  |   159 |  162 |   215 |       354 |
| Staging consecutive 20, second |   160 |  147 |   169 |       334 |
| Staging consecutive 20, third  |   243 |  385 |   254 |       333 |

The last runs meet the 500 ms budget. Startup and intermittent latency remain a release risk. A separate diagnostic sampled 39 of 180 requests through Wrangler. Two slow requests measured 1,492 and 708 ms on the client and 436 and 125 ms of Worker wall time respectively. [Worker wall time](https://developers.cloudflare.com/workers/observability/metrics-and-analytics/) and end-to-end latency measure different intervals. The sample does not distinguish network delay from isolate startup. Do not interpret the passing warm samples as a cold-start guarantee. Keep the draft stack separate from production.
