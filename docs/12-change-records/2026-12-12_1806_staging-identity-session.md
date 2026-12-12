# Persistent identity session staging rollout, 2026-12-12

**Created:** 2026-12-12 18:06 (Asia/Manila) · **Last updated:** 2026-12-12 18:06 (Asia/Manila)

## Change and authorization

The maintainer requested a pull request, passing GitHub Actions, a staging deployment, and browser verification. The release built frontend commit `2bbdb42c0b0c6f4f2fb8973ef8b016c601b012d5` and deployed it after both GitHub Actions jobs passed. The profile continues to use the existing staging FastAPI service binding and Supabase project. [Draft PR #3](https://github.com/crud-j/screely/pull/3).

## Deployment and recovery

Cloudflare confirmed that frontend Worker version `35b22f77-ba78-4612-8a83-e7e64979d5de` is serving 100% of staging traffic. Its previous version is `4bfa76fe-440b-4a3a-8edf-204dbdce0041`. Use the previous version for a frontend rollback and verify `/health` and the sign-in entrypoint afterward. [Frontend deployment guide](../../infrastructure/cloudflare/frontend/README.md).

## Verification

- Both **Verify** jobs passed before deployment. The database job reported pgTAP `Result: PASS` and one successful Chromium identity test that covered renewal and sign-out. [Predeployment GitHub Actions run](https://github.com/crud-j/screely/actions/runs/48960599200).
- The OpenNext build and Wrangler staging dry run passed for the deployed source commit. The live [API readiness probe](https://screely-api-staging.screely-staging.workers.dev/health/ready) returned HTTP 200 through Hyperdrive.
- Chromium confirmed that anonymous visits to `/profile` and `/profile/renew` redirected to the [staging sign-in page](https://screely-web-staging.screely-staging.workers.dev/sign-in). An invalid sign-in produced the expected error and issued no session cookies.
- The Agent Docs Kit 2.1.1 strict audit failed on the existing master architecture's 24 H1 headings. The other reported checks passed.

## Pending staging check

Supabase returned HTTP 403 when the CLI requested staging API keys to create a disposable Auth account. Once the maintainer signs the CLI in with project access, run the browser flow with a disposable staging account. Verify the owner's profile after sign-in and reload, remove only the access cookie to exercise renewal, then sign out and confirm the browser requires sign-in again. Check that Supabase rejects the revoked refresh token, and delete the test account. [Identity QA checklist](../08-testing/IDENTITY_PROFILE_QA_2026-12-12.md) · [Supabase access control](https://supabase.com/docs/guides/platform/access-control).
