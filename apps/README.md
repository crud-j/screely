# Applications

`web` is the Next.js app and `api` is the FastAPI modular monolith. Cloudflare runs each as a separate Worker. Shared application code belongs in `packages/` when both the ownership and the consumers are clear.
