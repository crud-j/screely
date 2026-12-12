# Discovery and media QA — 2026-12-12

**Created:** 2026-12-12 22:25 (Asia/Manila) · **Last updated:** 2026-12-12 22:25 (Asia/Manila)

## Local setup

Start Docker and Supabase, apply Alembic through 20261212_05 and run pgTAP per [database development](../04-database/development.md). Use an isolated database. Load supabase/fixtures/catalog.sql once. Follow the [Verify database job](../../.github/workflows/verify.yml) to pass the local bindings, build Next.js, start Pywrangler local-db with emulated R2 and run the identity, catalog and submission Chromium scenarios serially. Keep the local fixture credentials out of hosted environments. Run pnpm check for the PNG, SEO and regression tests.

## Full cycle

- DISC-01 — Search /apps by keyword. Test category and tag directories, platform filtering, sorting and pagination. Draft, suspended and unknown slugs must remain hidden from results, detail and sitemap.
- DISC-02 — As moderator at /admin/publication, create or rename a label. As developer, select categories, tags and platforms at /submit and follow the [revision flow](DEVELOPER_SUBMISSIONS_QA_2026-12-12.md). Confirm the selections survive revision. Approval alone leaves the URL private.
- MED-01 — At /dashboard/developer/apps choose Manage screenshots. Upload an 8-bit RGB PNG with alt, source and device metadata. Verify the thumbnail, primary selection and private preview. Exercise invalid, oversized and truncated images with tests/test_png.py in the API.
- MED-02 — Publish the app from a different moderator account. Expect 404 for its pending image. Approve the screenshot separately. Check the gallery, then hide and remove the image and verify public denial. For manual ordering, upload two images and change position or primary.
- LIB-01 — Add and remove a favorite. Verify another account cannot see it. Create a collection, add a published app, set membership positions, share it and check the public URL without cookies. Switch back to private to revoke access. Check duplicate prevention and cross-owner isolation in discovery.test.sql.
- SEO-01 — Inspect app canonical, Open Graph image and JSON-LD. Expect local robots denial and a published-only API sitemap. Unit tests use a synthetic HTTPS origin to exercise indexing opt-in. Check hosted absolute URLs only after configuring the real domain.
- CLEAN-01 — Remove disposable screenshots before removing apps. Verify that the test accounts, apps and collections have been removed. A failed test may leave unreferenced objects in local Wrangler storage. Reconcile these in the isolated bucket only.
