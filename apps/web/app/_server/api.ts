import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";

type WorkerBindings = {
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

export function fetchApi(
  path: string,
  headers?: HeadersInit,
  body?: string,
): Promise<Response> {
  const api = workerBindings().SCREELY_API;
  const origin = api
    ? "https://screely-api.internal"
    : process.env.SCREELY_API_URL;
  if (!origin) throw new Error("Screely API binding is missing");

  const request = new Request(new URL(path, origin), {
    headers,
    method: body ? "POST" : "GET",
    body,
    redirect: "manual",
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  return api ? api.fetch(request) : fetch(request);
}
