import { workerBindings } from "../../_server/api";

const assetPath = "/assets/screely-autumn-breeze-sway.mp4";

export async function GET(request: Request) {
  const assetUrl = new URL(assetPath, request.url);
  const assets = workerBindings().ASSETS;
  if (!assets) return Response.redirect(assetUrl, 307);

  const asset = await assets.fetch(
    new Request(assetUrl, { method: request.method }),
  );
  if (!asset.ok) return asset;

  const headers = new Headers(asset.headers);
  headers.set("Accept-Ranges", "bytes");
  const range = request.headers.get("Range");
  const match = range && /^bytes=(\d*)-(\d*)$/i.exec(range);
  const validator = request.headers.get("If-Range");
  if (
    request.method === "HEAD" ||
    !match ||
    (!match[1] && !match[2]) ||
    (validator && validator !== headers.get("ETag"))
  ) {
    return new Response(asset.body, { status: 200, headers });
  }

  // Workers Static Assets sends the full file even for Range requests.
  const bytes = await asset.arrayBuffer();
  const size = bytes.byteLength;
  const start = match[1]
    ? Number(match[1])
    : Math.max(0, size - Number(match[2]));
  const end =
    match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  headers.delete("Content-Encoding");
  if (start >= size || end < start) {
    headers.set("Content-Range", `bytes */${size}`);
    headers.set("Content-Length", "0");
    return new Response(null, { status: 416, headers });
  }

  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(bytes.slice(start, end + 1), { status: 206, headers });
}

export { GET as HEAD };
