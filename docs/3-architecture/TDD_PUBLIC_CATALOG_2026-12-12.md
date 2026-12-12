# Phase 2 public application catalog

**Created:** 2026-12-12 18:42 (Asia/Manila) · **Last updated:** 2026-12-12 18:50 (Asia/Manila)

**Status:** Implemented and verified locally.

## Summary and requirements

The first Phase 2 increment lets visitors browse published apps and open public detail pages. It implements the catalog read paths in MOD-04 and MOD-16, the public routes in MEA §10.2, and basic page metadata. The catalog starts empty when no apps have been published.

## Context and design

FastAPI serves the catalog through the existing Hyperdrive binding. Next.js uses the existing Cloudflare service binding or the local API URL. List pages show 20 apps in stable slug order. The detail page uses the slug in its URL and sets its title and description from the stored app. Submission, editing, and media are later Phase 2 work.

## Data and authorization

Alembic creates `public.apps` with a generated ID, unique slug, name, summary, description, and publication status. The dedicated catalog reader can select rows marked `PUBLISHED` through PostgreSQL row-level security. The runtime login switches to that role for the duration of each transaction. Public routes require no account. The catalog reader has no write permissions.

## Interfaces and failure modes

- `GET /api/v1/apps?page=1` returns a page and indicates whether more results are available.
- `GET /api/v1/apps/{slug}` returns a published app. An invalid, missing, or unpublished slug returns HTTP 404.
- `/apps` and `/apps/[slug]` are public. A missing or unpublished app shows a 404. The pages show an unavailable state when the API cannot load catalog data.

## Rollout and rollback

Apply the migration before rolling out the API. Grant the Hyperdrive runtime login permission to set `screely_catalog_reader` with inheritance disabled, then deploy the API and web Workers. For application rollback, restore the previous Worker versions. Keep catalog rows if the database contains entries.

## Test plan

Use disposable local fixtures for published and unpublished states. Verify anonymous list and detail access, pagination, metadata, hidden drafts and suspended apps, missing slugs, and database role permissions through local Supabase and the Python Worker. [QA checklist](../08-testing/PUBLIC_CATALOG_QA_2026-12-12.md) · [Verification results](../12-change-records/2026-12-12_1850_public-catalog.md).
