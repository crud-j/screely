import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";

type WorkerBindings = {
  ASSETS?: { fetch(request: Request): Promise<Response> };
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
  SCREELY_API?: { fetch(request: Request): Promise<Response> };
};

export function workerBindings(): WorkerBindings {
  try {
    return getCloudflareContext().env as WorkerBindings;
  } catch {
    // Plain Next.js runs without a Worker context.
    return {};
  }
}

export async function fetchApi(
  path: string,
  headers?: HeadersInit,
  body?: string | ArrayBuffer,
): Promise<Response> {
  const api = workerBindings().SCREELY_API;
  const origin = api
    ? "https://screely-api.internal"
    : process.env.SCREELY_API_URL;
  if (!origin) throw new Error("Screely API binding is missing");

  for (let attempt = 0; ; attempt++) {
    const target = new URL(path, origin);
    if (attempt) target.searchParams.set("_retry", String(attempt));
    const request = new Request(target, {
      headers,
      method: body ? "POST" : "GET",
      body,
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const response = await (api ? api.fetch(request) : fetch(request));
    if (body || response.status !== 503 || attempt >= 4) return response;
    await response.arrayBuffer();
    await new Promise((resolve) => setTimeout(resolve, 80 * (attempt + 1)));
  }
}
