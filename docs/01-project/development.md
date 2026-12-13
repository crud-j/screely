# Local development

**Created:** 2026-12-12 15:12 (Asia/Manila) · **Last updated:** 2026-12-13 21:37 (Asia/Manila)

Use Node.js 24 with pnpm 11.1.1, Python 3.13 or 3.14, and uv 0.13.9. The API's native development environment defaults to Python 3.13. The pinned compatibility date selects Python 3.14 in Cloudflare. Docker and Supabase CLI 2.105.0 are used for the optional local database stack.

Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
uv sync --locked --project apps/api
pnpm dev
```

The Next.js app runs on `http://localhost:3000`. Wrangler serves the API entrypoint and its private FastAPI binding on `http://127.0.0.1:8787`. Run `pnpm --filter @screely/web dev` or `pnpm --filter @screely/api dev` to start one app at a time. The web Worker exposes `/health`. The API exposes `/health`, `/health/live`, and `/health/ready`. Readiness returns HTTP 503 until its Hyperdrive binding can execute a database probe. `/docs` on the API serves the generated OpenAPI UI.

See [environment variable names](../../.env.example) and the [database setup](../04-database/development.md). Next.js reads web configuration from `apps/web/.env.local` when needed. The Python Worker reads its runtime bindings from Wrangler. The initial web page and API liveness do not require credentials.

## Run sponsorship pricing locally

**Simulated payments only.** Start [local Supabase and migrations](../04-database/development.md) first. Keep local `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and a random `SIMULATOR_KEY` of at least 32 characters in ignored `apps/api/.dev.vars.local-db`. Local delivery uses capture. No payment provider, card details, email delivery key or hosted credentials are needed.

Before changing an environment, use a trusted database operator session to run the [payment inventory](../../scripts/verification/payment-inventory.sql) with psql. For the local cluster use the following command from the repository root.

```sh
docker exec -i supabase_db_screely psql -X -U postgres -d postgres < scripts/verification/payment-inventory.sql
```

In PowerShell, pipe `Get-Content -Raw scripts/verification/payment-inventory.sql` to the same Docker command without the input redirection. Expect exit 0 and either an empty list or grouped counts with zero blockers. Quoted cents count each attempt, including retries. Reconcile those totals by source, environment, currency, status and refund state. A processing hosted attempt, unconfirmed hosted refund, missing paid reference, ambiguous source or quote mismatch stops rollout. Review with the owner before proceeding. Keep the historical ledger intact. Never submit a simulator decision for a hosted attempt.

The public Worker's [environment configuration](../../apps/api/edge.toml) enables new simulated checkout only with the literal string `true` for `SIMULATED_CHECKOUT_ENABLED` and a valid simulator key in `local-db`, `ci` or separately authorized isolated staging. The local configuration opts in. Staging defaults to paused. Old product IDs and access tokens cannot enable a hosted session. The optional existing `POLAR_SANDBOX_WEBHOOK_SECRET` is restricted to checking inbound historical callbacks. A signed result that conflicts with the ledger or would change it requires review.

Set the local Hyperdrive connection in the API shell as described in the database guide. Start the API and web in separate terminals.

```sh
pnpm --filter @screely/api dev --env local-db --local --test-scheduled
pnpm --filter @screely/web dev
```

Wait for `http://127.0.0.1:8787/health/ready` to return HTTP 200. Set `SCREELY_API_URL` in `apps/web/.env.local` to `http://127.0.0.1:8787` and use local Supabase settings there. Restart Next.js after changing its environment. Open [pricing](http://127.0.0.1:3000/pricing). The three prices are USD 19, 49 and 99 per reserved calendar month. As the verified owner of an eligible, approved campaign, reserve dates and submit a test payment before the hold deadline. Use a separate administrator account at `/admin/payments` to decline or confirm it.

To pause checkout, restart local Wrangler with `--var SIMULATED_CHECKOUT_ENABLED:false` appended to the API command. Keep the simulator key, scheduler, queue and request limits in place. Confirm the owner sees no checkout action and POST to `/api/v1/placements/{pid}/checkout` returns 404. For an existing attempt, select **Hold callback for reconciliation** before confirming. Trigger the local schedule at `http://127.0.0.1:8787/cdn-cgi/handler/scheduled?cron=*/5+*+*+*+*` and refresh subscriptions. Check that the payment settled and a notice was captured. Check the simulated refund as an administrator. Restart with the original local configuration to reopen simulated checkout.

For rollback, keep checkout paused and use only compatible Workers with hosted traffic disabled. Earlier builds can resume polling with old credentials. Prefer a forward fix if isolation is uncertain. Recheck the inventory, historical reads, signed displays and notice capture before reopening. No B1 migration or credential change is needed. See the [provider proposal and evidence checklist](../11-decisions/ADR-014_sponsorship-payments_2026-12-13.md).

Run `node scripts/verification/phase3a.mjs local` to measure four simultaneous uncached reads over 20 rounds including first use. Add `--extended` for 60. Allow a fresh 60-second read budget between runs. Pricing opens from either landing header, at `/pricing?theme=dark` or `/pricing`. With a fresh 60-second event window, add `--burst` to check 120 invalid events and ten throttled requests. Avoid other catalog traffic during the probe. A nonzero exit is a failed probe. The [staging verification record](../12-change-records/2026-12-13_1910_phase3a-verification.md) includes startup and sustained samples.

## Verify the workspace

```sh
pnpm peers check
pnpm check
pnpm --filter @screely/web exec playwright install chromium
pnpm test:e2e
pnpm audit --audit-level high
uv audit --locked --project apps/api
pnpm --filter @screely/api migrations:check
```

`pnpm check` runs Prettier and Ruff format checks, ESLint and Ruff linting, TypeScript and Mypy, Vitest and Pytest, and the Next.js production build. Playwright uses that production build. Install Chromium only if the requested revision is missing. On a minimal Linux CI image, use `playwright install --with-deps chromium` to install OS dependencies as well.

## Verify the Cloudflare runtimes

```sh
pnpm --filter @screely/api cloudflare:build
pnpm --filter @screely/web cloudflare:build
pnpm verify:workers
```

The API build is a deployment dry run. OpenNext builds a local Worker bundle. For OpenNext on Windows, run these frontend commands in WSL from a checkout on the Linux filesystem. `pnpm verify:workers api` and `pnpm verify:workers web` run each Worker smoke test separately. To leave the frontend Worker running interactively after bundling, use `pnpm --filter @screely/web cloudflare:preview`. [OpenNext platform support](https://opennext.js.org/cloudflare).

`apps/api/uv.lock` locks the native Python workspace. `apps/api/pylock.toml` locks the WebAssembly Worker dependencies separately. When changing an API runtime dependency, review both lockfile diffs after syncing with uv and Pywrangler. Install a package into the Worker dependency set only after confirming a compatible pure-Python or PyEmscripten build and running the Worker smoke test.
