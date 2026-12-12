# Persistent profile sign-in and sign-out, 2026-12-12

**Created:** 2026-12-12 17:50 (Asia/Manila) · **Last updated:** 2026-12-12 17:54 (Asia/Manila)

## Change and authorization

After identity PR #2 merged, the maintainer requested a profile page that survives refresh and requires sign-in after logout. Sign-in now issues Secure, HttpOnly, host-only session cookies and redirects to `/profile`. The page loads the owner's profile through the existing FastAPI endpoint. The renewal route rotates the Supabase token pair once the access cookie expires. Sign-out clears both cookies and requests revocation of the current Supabase session.

This web-only change uses the existing local environment variables and hosted Worker bindings. [Identity technical design](../3-architecture/TDD_IDENTITY_PROFILE_2026-12-12.md#session-persistence-follow-up).

## How to verify

Run the [identity QA checklist](../08-testing/IDENTITY_PROFILE_QA_2026-12-12.md). The Playwright test opens the profile while signed out, signs in, reloads the page with a valid cookie, removes the access cookie to exercise renewal, signs out, and confirms the revoked refresh token can no longer be exchanged.

## Verification evidence

- `pnpm check` passed. The Next.js build reported `/profile` and `/profile/renew` as dynamic routes.
- Alembic upgraded the local database to head, pgTAP passed, and the local Python Worker returned HTTP 200 at `/health/ready`.
- After an initial browser timeout, a serial Playwright run passed both tests against local Supabase and Pywrangler. It verified profile persistence, cookie attributes, refresh-token rotation, logout, the signed-out redirect, and existing owner-isolation checks.
- The OpenNext build completed in WSL with the pinned workspace lockfile. A generated re-export file contained null bytes after that run. Restoring the adapter's generated re-export in the local build output allowed Wrangler to start, and both Playwright tests passed against the local OpenNext Worker.
- Wrangler's staging deployment dry run passed and resolved the existing API service binding and static assets.
- The Agent Docs Kit 2.1.1 strict audit continues to report 24 H1 headings in the existing master architecture. The other reported checks passed.
