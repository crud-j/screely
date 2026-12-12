# Frontend Worker

The active Wrangler configuration lives in [`apps/web/wrangler.jsonc`](../../../apps/web/wrangler.jsonc) alongside the OpenNext build configuration. The Worker serves its generated assets through the `ASSETS` binding.

The staging sign-in server action reads `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` from the Worker bindings at runtime. From `apps/web`, supply the matching key with `pnpm exec wrangler secret put SUPABASE_PUBLISHABLE_KEY --env staging`.

The frontend calls the staging API through the `SCREELY_API` HTTP service binding. Local Next.js uses `SCREELY_API_URL` for the API endpoint. [Cloudflare HTTP service bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/http/).

Build with `pnpm cloudflare:build` on Linux or WSL, then run `pnpm exec wrangler deploy --env staging --no-autoconfig` from `apps/web` to deploy the generated Worker with the checked-in Wrangler configuration. Deploy the API first and verify its readiness. Sign in on the [staging frontend](https://screely-web-staging.screely-staging.workers.dev/sign-in) and verify that the displayed profile belongs to the authenticated account.

## Discovery metadata

Supply `NEXT_PUBLIC_APP_URL` at build time for canonical URLs, social previews and structured data. For staging, use the staging web origin and leave `NEXT_PUBLIC_INDEXING` unset. Only set it to `enabled` on an HTTPS production domain intended for indexing. Worker preview domains ending in workers.dev are excluded. Rebuild OpenNext when these settings change. Check /robots.txt and /sitemap.xml before enabling search engine access.
