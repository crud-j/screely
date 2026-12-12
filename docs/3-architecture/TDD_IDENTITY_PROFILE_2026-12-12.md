# Identity and profile technical design

**Created:** 2026-12-12 15:15 (Asia/Manila) · **Last updated:** 2026-12-12 17:34 (Asia/Manila)

**Status:** Accepted by the maintainer for the first Phase 1 flow.

## Summary and requirements

Connect Supabase email/password sign-in to one authorized profile read. This covers the initial flow for MEA MOD-01 (identity) and the role boundary for MOD-02 (access). Success means a signed-in user receives their own profile through FastAPI, an invalid or absent bearer token gets HTTP 401, and a different account's profile is inaccessible.

## Context and design

Next.js accepts the email and password in a server action. Supabase Auth issues the bearer token. The action immediately calls FastAPI and returns only the profile to the browser. This first flow confirms identity in one request. Session persistence, registration UI, and elevated-role administration are future flows.

FastAPI verifies the bearer with Supabase Auth's user endpoint and takes the owner UUID from that response. The read runs over the Worker Hyperdrive binding with a transaction-scoped database reader role and verified owner identity. The query includes an explicit owner predicate and PostgreSQL enforces owner-only RLS for that role. End-user PostgREST access uses the Supabase authenticated role and its own owner-only policy.

## Data and authorization

Alembic creates `public.profiles` and `public.user_roles` linked to `auth.users` with delete cascades. The profile is provisioned by a database trigger and existing Auth users are backfilled. Profiles have a user UUID and an optional display name. The user owns their own profile read. A registered user has the ordinary read capability by default. Developer, sponsor, moderator, administrator and super-administrator assignments can coexist. Application roles are stored by trusted database operations and clients receive no role assignment privileges.

## Interfaces and failure modes

- `/sign-in` accepts an email and password. The web server returns a generic authentication or service error when needed.
- `GET /api/v1/users/me` accepts a Supabase bearer token. It returns the verified owner's ID and display name. The endpoint returns 401 for unauthenticated requests, 404 when the verified owner has no profile, or 503 when a dependency is unavailable. Profile responses are private and uncached.
- Auth credentials stay with Supabase, and bearer tokens flow only between the web server, FastAPI, and Supabase. The Worker uses server configuration names `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`.

## Rollout and rollback

Apply Alembic to the isolated local Supabase database first. Deployments that enable profile reads need a Hyperdrive login authorized to assume the restricted reader role. For an application rollback, disable the sign-in entrypoint and roll back the Workers before considering a schema rollback. The migration downgrade drops profile and role data and requires an explicit decision on any populated environment.

## Test and evidence

Verify the local Auth sign-in and actual Worker profile response with a disposable local account. Check rejected unauthenticated requests, owner visibility, client role-write restrictions, and migration graph loading. Record verified results in the associated Phase 1 change record.

## Session persistence follow-up

The maintainer requested a profile that survives a browser refresh and requires sign-in again after logout. The sign-in action stores the Supabase token pair in host-only, Secure, HttpOnly, SameSite=Lax cookies and redirects to `/profile`. The profile is rendered from a fresh request to the existing owner-only API. The access cookie expires shortly before its token. When only the refresh cookie remains, a no-store route exchanges it with Supabase, rotates both cookies, and returns the browser to the profile. The refresh cookie has a 30-day lifetime per rotation.

The sign-out action clears both cookies and attempts Supabase logout for the current session. On an expired access token it uses the refresh token to identify the session. If Auth is temporarily unavailable, the browser session still ends. An already issued Supabase JWT can remain valid until expiry. The profile page returns callers with missing or rejected credentials to sign-in and never renders a profile on an upstream error. No database migration is required. Roll back by restoring the previous web Worker version.

Extend the existing identity browser test to verify an anonymous profile request, profile reload, refresh-token rotation, logout, and a second attempt to open the profile. Verify the logout refresh token is rejected and preserve the existing cross-account checks. [QA checklist](../08-testing/IDENTITY_PROFILE_QA_2026-12-12.md).

## Decision log

The maintainer approved this flow and the standard Kit documentation template on December 12, 2026.

[Supabase user data and RLS](https://supabase.com/docs/guides/auth/managing-user-data) · [Supabase authenticated user lookup](https://supabase.com/docs/reference/javascript/auth-getuser) · [Hyperdrive connection pooling](https://developers.cloudflare.com/hyperdrive/concepts/connection-pooling/)
