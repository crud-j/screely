# Database development

Use the Supabase CLI from the repository root with a running Docker engine for the local stack.

The local stack enables PostgreSQL and Supabase Auth. The local Storage service is disabled while Screely's object storage provider decision is open.

```sh
supabase start
```

Set `DATABASE_URL` to the local database DSN shown by `supabase status` and append `?sslmode=disable`. Apply the application migrations before running pgTAP.

```sh
uv run --locked --project apps/api alembic -c apps/api/alembic.ini upgrade head
supabase test db --local
```

Use `supabase stop` when you finish.

For the Worker database smoke test, start Supabase, set `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` in the shell to the local database connection string, and run `pnpm --filter @screely/api dev --env local-db`. Request `/health/ready` on the API to check the database path. The local binding uses a placeholder ID and Wrangler connects to the local origin. Use the real binding for a staging check. [Cloudflare Hyperdrive local development](https://developers.cloudflare.com/hyperdrive/configuration/local-development/).

With the same connection variable set, `pnpm verify:workers api-db` starts a temporary Worker and asserts that database readiness returns HTTP 200.

Alembic owns the application tables and SQLAlchemy model schema. Put revisions in `apps/api/migrations/versions/`. `supabase/migrations/` is reserved for Supabase-specific setup and policies. Coordinate their order when a Supabase change refers to an Alembic-managed table. Keep each schema object in one migration history. `supabase/seed.sql` is reserved for local fixtures.

`pnpm --filter @screely/api migrations:check` loads and validates the revision graph offline. To apply future Alembic migrations, provide `DATABASE_URL` to the migration host and run `uv run --locked --project apps/api alembic -c apps/api/alembic.ini upgrade head` from the root. The connection defaults to `sslmode=verify-full`. For a local database without TLS, set the URL query parameter `sslmode=disable` explicitly. Configure the staging and production Hyperdrive resources using the [Worker integration instructions](../../infrastructure/cloudflare/backend/README.md).
