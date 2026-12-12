# Identity profile verification

**Created:** 2026-12-12 15:27 (Asia/Manila) · **Last updated:** 2026-12-12 18:47 (Asia/Manila)

## Run in GitHub Actions

Open the **Verify** workflow and select the **database** job. In the **Verify identity and public catalog** step, expect the identity test to pass alongside the catalog test. The job uses a local Supabase stack on the runner, applies Alembic migrations, and waits for the API Worker to report database readiness.

## Run locally

Run this checklist against a local Supabase stack. It creates and cleans up two disposable Auth accounts.

1. Start the local Supabase stack and apply the API's Alembic migrations using the local database connection. [Database development](../04-database/development.md).
2. Start Pywrangler in `local-db` with the local Hyperdrive connection variable and Worker bindings `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Verify `/health/ready` returns 200.
3. From the web test shell, set `SCREELY_IDENTITY_TEST=1`, the same Supabase URL and publishable key, `SCREELY_API_URL` pointing to the Worker, and `SUPABASE_LOCAL_SERVICE_ROLE_KEY` from the local stack. Use `pnpm build` followed by `pnpm test:e2e`. The service role is used only by the local test to create and delete disposable accounts.
4. Open `/profile` while signed out and verify it redirects to `/sign-in`. Sign in and check that `/profile` shows the signed-in account ID. Refresh and verify the same ID is present.
5. Remove only the access cookie and refresh again. Verify that the renewal route rotates the refresh token and returns to the same owner's profile.
6. Sign out and reopen `/profile`. Verify that the browser requires sign-in, both session cookies are gone, and Supabase rejects the revoked refresh token.
7. The identity test also verifies that the other owner's profile is invisible, the API rejects missing and invalid bearer tokens, and an authenticated user cannot grant themselves an administrator role.

[Identity technical design](../3-architecture/TDD_IDENTITY_PROFILE_2026-12-12.md).
