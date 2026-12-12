import { readSession } from "../../_identity/session";
import { fetchApi } from "../../_server/api";
export const dynamic = "force-dynamic";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response(null, { status: 404 });
  const query = new URL(request.url).searchParams;
  const preview = query.has("preview");
  const token = preview ? (await readSession()).accessToken : null;
  if (preview && !token) return new Response(null, { status: 401 });
  const res = await fetchApi(
    "/api/v1/media/" +
      id +
      (preview ? "/preview" : "") +
      (query.has("thumb") ? "?thumb=true" : ""),
    token ? { Authorization: "Bearer " + token } : undefined,
  ).catch(() => null);
  if (!res?.ok || res.headers.get("content-type") !== "image/png")
    return new Response(null, { status: res?.status === 404 ? 404 : 503 });
  return new Response(res.body, {
    headers: {
      "Content-Type": "image/png",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
