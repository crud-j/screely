import { afterEach, expect, test, vi } from "vitest";
import { workerBindings } from "../../app/_server/api";
import { GET, HEAD } from "../../app/footer-artwork/video/route";

vi.mock("../../app/_server/api", () => ({ workerBindings: vi.fn() }));

const url = "https://screely.example/footer-artwork/video";
const video = new Uint8Array([1, 2, 3, 4, 5]);

function mockAssetBinding() {
  const fetch = vi.fn(async (request: Request) => {
    expect(new URL(request.url).pathname).toBe(
      "/assets/screely-autumn-breeze-sway.mp4",
    );
    return new Response(request.method === "HEAD" ? null : video, {
      headers: {
        "Content-Type": "video/mp4",
        "Content-Length": String(video.length),
        ETag: '"original"',
      },
    });
  });
  vi.mocked(workerBindings).mockReturnValue({ ASSETS: { fetch } });
}

afterEach(() => vi.resetAllMocks());

test.each([
  ["bytes=0-1", "bytes 0-1/5", [1, 2]],
  ["bytes=3-", "bytes 3-4/5", [4, 5]],
  ["bytes=-1", "bytes 4-4/5", [5]],
])("serves %s from the Worker asset", async (range, contentRange, body) => {
  mockAssetBinding();
  const response = await GET(new Request(url, { headers: { Range: range } }));
  expect(response.status).toBe(206);
  expect(response.headers.get("Content-Range")).toBe(contentRange);
  expect(response.headers.get("Accept-Ranges")).toBe("bytes");
  expect(response.headers.get("Content-Length")).toBe(String(body.length));
  expect([...new Uint8Array(await response.arrayBuffer())]).toEqual(body);
});

test("rejects an unsatisfiable byte range", async () => {
  mockAssetBinding();
  const response = await GET(
    new Request(url, { headers: { Range: "bytes=5-" } }),
  );
  expect(response.status).toBe(416);
  expect(response.headers.get("Content-Range")).toBe("bytes */5");
});

test("serves HEAD headers and falls back to the full file for a stale If-Range", async () => {
  mockAssetBinding();
  const head = await HEAD(new Request(url, { method: "HEAD" }));
  expect(head.status).toBe(200);
  expect(head.headers.get("Content-Length")).toBe("5");
  expect(head.headers.get("Accept-Ranges")).toBe("bytes");
  expect(head.body).toBeNull();

  const stale = await GET(
    new Request(url, {
      headers: { Range: "bytes=0-1", "If-Range": '"stale"' },
    }),
  );
  expect(stale.status).toBe(200);
  expect(new Uint8Array(await stale.arrayBuffer())).toEqual(video);
});

test("redirects to Next.js static serving in local development", async () => {
  vi.mocked(workerBindings).mockReturnValue({});
  const response = await GET(new Request(url));
  expect(response.status).toBe(307);
  expect(response.headers.get("Location")).toBe(
    "https://screely.example/assets/screely-autumn-breeze-sway.mp4",
  );
});
