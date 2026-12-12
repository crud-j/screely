# Frontend Worker

The active Wrangler configuration lives in [`apps/web/wrangler.jsonc`](../../../apps/web/wrangler.jsonc) alongside the OpenNext build configuration. The Worker serves its generated assets through the `ASSETS` binding.

Set the frontend's public variables at build time for each environment. Configure account access, routes and cache resources in the target Cloudflare account before enabling deployment.
