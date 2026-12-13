# Local scheduled handler verification

**Created:** 2026-12-13 19:12 (Asia/Manila) · **Last updated:** 2026-12-13 19:12 (Asia/Manila)

Codex (GPT-6) corrected the [development guide](../01-project/development.md#run-sponsorship-pricing-locally) and documentation index during the authorized SP-2 verification. The original local schedule URL in the [setup change](2026-12-13_1910_phase3a-verification.md) returned HTTP 404. With the Worker running in local database mode and `--test-scheduled`, the same `/cdn-cgi/handler/scheduled?cron=*/5+*+*+*+*` request as the sponsorship browser suite returned HTTP 200. The pinned strict Kit audit passed on the preceding setup change. No application, database or deployment change.
