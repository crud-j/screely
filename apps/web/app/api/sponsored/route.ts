import { fetchApi } from "../../_server/api";

export const dynamic = "force-dynamic";
export async function GET() {
  const response = await fetchApi("/api/v1/sponsored-apps").catch(() => null);
  return Response.json(response?.ok ? await response.json() : [], {
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function POST(request: Request) {
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    Number(request.headers.get("content-length")) > 1500
  )
    return new Response(null, { status: 400 });
  const data = await request.text();
  if (data.length > 1500) return new Response(null, { status: 413 });
  const response = await fetchApi(
    "/api/v1/sponsored-apps/events",
    { "Content-Type": "application/json" },
    data,
  ).catch(() => null);
  return new Response(null, { status: response?.status ?? 503 });
}
