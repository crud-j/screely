# Authenticated staging session verification, 2026-12-12

**Created:** 2026-12-12 18:20 (Asia/Manila) · **Last updated:** 2026-12-12 18:20 (Asia/Manila)

The maintainer signed the Supabase CLI in with access to the Screely staging project. The authenticated check postponed in the [staging rollout record](2026-12-12_1806_staging-identity-session.md) then ran against frontend Worker version `35b22f77-ba78-4612-8a83-e7e64979d5de`, which was serving 100% of staging traffic.

## Browser results

- The staging API readiness probe returned HTTP 200 over Hyperdrive. Its profile endpoint returned HTTP 401 for a request without credentials.
- A disposable Supabase account signed in from Chromium. The deployed `/profile` page displayed the account's own profile ID and preserved it after reload. The response used `Cache-Control: no-store`. Both session cookies were persistent, Secure, HttpOnly, and SameSite=Lax.
- Removing only the access cookie triggered `/profile/renew`. Supabase rotated the refresh token, restored the access cookie, and returned the browser to the same profile.
- Sign-out cleared both session cookies. Reopening `/profile` redirected the browser to sign-in. A direct Supabase request to exchange the revoked refresh token returned HTTP 400.
- The disposable account was deleted. Supabase Auth Admin confirmed it was absent with HTTP 404.

The evidence is associated with [PR #3](https://github.com/crud-j/screely/pull/3) and follows the [identity QA checklist](../08-testing/IDENTITY_PROFILE_QA_2026-12-12.md). The Agent Docs Kit 2.1.1 strict audit reports the existing master architecture's 24 H1 headings as its only failing check.
