# Phase 2 discovery and media — 2026-12-12

**Created:** 2026-12-12 22:03 (Asia/Manila) · **Last updated:** 2026-12-12 22:29 (Asia/Manila)

**Status:** Approved and implemented locally.

## Scope and plan

Complete the remaining MEA Phase 2 deliverables (MOD-04 to MOD-11 and MOD-24). Build on PR #5's owner profiles, immutable submission attempts and independent moderation. Implement the database and role boundaries first, then FastAPI, Next.js and local Worker integration tests.

1. Let developers classify submissions with categories, tags and platforms. Support moderated publication as an explicit step after independent approval. Provide taxonomy management and public browse routes.
2. Use PostgreSQL for published-only text search, filters, sorting and related apps. Keep search in the existing database until volume justifies Meilisearch.
3. Store validated screenshots and thumbnails in private Cloudflare R2. Start with bounded PNG input, decode and normalize server-side, record alt text, description, source, platform, device, dimensions, order, primary image and visibility. Restrict edits to owners and require independent moderation before public delivery.
4. Support deduplicated private favorites and ordered personal collections, private by default, with explicit public sharing and moderator curation. Only published apps appear to visitors.
5. Expand public application pages with galleries, classification, related apps, saving controls and attribution. Add dynamic titles, descriptions, canonical URLs, social previews, structured data, robots and sitemap with private and nonproduction indexing controls.

## Architecture, alternatives and failure handling

Use Alembic after 20261212_04, restricted PostgreSQL access via Hyperdrive and verified Supabase subjects. Next.js uses the API service binding and server-side session. Public endpoints never return private account IDs. Fail closed on missing bindings or authorization. Return safe validation, missing and unavailable states. Private R2 avoids public bucket URLs and a second vendor credential. Worker-side processing avoids a paid image service. No hosted resource creation or deployment in this change.

## Rollout, rollback and checks

Provision isolated private storage, apply the migration and restricted grants, then deploy API and web. Restore web then API to roll back, retaining schema and objects until reconciled. Test search and pagination, taxonomy, cross-user denial, image validation and visibility, favorites, collection ordering and sharing, publication, public metadata and sitemap using disposable local fixtures. Run pgTAP, workspace checks, browser tests, Pywrangler and OpenNext.

## Decisions and built versus proposed

2026-12-12 — The owner approved PostgreSQL, R2, Worker-side PNG processing, independent moderation and opt-in public sharing. The [QA checklist](../08-testing/DISCOVERY_QA_2026-12-12.md) and [verification record](../12-change-records/2026-12-12_2229_discovery.md) cover local evidence.

Revision 20261212_05 adds a discovery schema. One terms table distinguishes category, tag and platform. Classification belongs to a submission attempt. A published view projects approved classifications, the visible cover and popularity by favorite count. The catalog uses case-insensitive substring search and 20-item pagination. GET /api/v1/apps accepts q, category, tag, platform, sort and page. GET /api/v1/terms lists choices. Moderators create or rename terms and explicitly publish approved apps in /admin/publication.

GET /api/v1/library returns the authenticated account's favorites and collections. PostgreSQL row policies restrict mutations to the owner. The shared view hides account IDs and unpublished members. Collections use stable UUID links and numeric member positions. Moderator-owned collections can carry a curated label.

The API stores generated object keys in PostgreSQL and uses a provider-neutral adapter with put, get and delete operations. Uploads are limited to 12 per app, 2 MiB each, 4096 pixels per side and 2.5 million pixels. The decoder checks PNG chunks, CRCs, scanlines and bounded decompression, strips ancillary metadata and generates thumbnails up to 320 pixels. The API checks visibility on every image request. Metadata is supplied at upload. To replace an image or change its caption, remove it and submit a new image for review.

GET /api/v1/sitemap only lists public paths. The web Worker builds canonical, social and structured metadata. Indexing requires an explicit production build setting. See the [frontend settings](../../infrastructure/cloudflare/frontend/README.md) and [storage runbook](../../infrastructure/cloudflare/backend/README.md).
