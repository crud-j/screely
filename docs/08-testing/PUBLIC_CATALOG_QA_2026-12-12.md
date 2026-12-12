# Public catalog verification

**Created:** 2026-12-12 18:48 (Asia/Manila) · **Last updated:** 2026-12-12 18:48 (Asia/Manila)

## Run the checks

1. Start a disposable local Supabase stack and apply Alembic. Run `supabase test db --local` and confirm the catalog role can read published rows and cannot write or read internal IDs. [Database development](../04-database/development.md).
2. With an empty app table, load the [browser fixtures](../../supabase/fixtures/catalog.sql) using `supabase db query --local --yes --file supabase/fixtures/catalog.sql`. Start the API Worker with `--env local-db` and confirm `/health/ready` returns HTTP 200.
3. Build the web app. Set `SCREELY_API_URL` to `http://127.0.0.1:8787` and `SCREELY_CATALOG_TEST=1` in the shell. Run `pnpm --filter @screely/web test:e2e catalog.spec.ts`.
4. Open the catalog from the public home page. Verify 20 apps on page one and the remaining app on page two. Open an app and check its name, title metadata, summary, and description.
5. Open direct URLs for draft, suspended, and missing apps. Expect HTTP 404 from the API and the web page. The browser test also checks an invalid slug and an invalid API page number.

On GitHub Actions these checks run against disposable data in the **database** job under **Verify identity and public catalog**. [Technical design](../3-architecture/TDD_PUBLIC_CATALOG_2026-12-12.md).
