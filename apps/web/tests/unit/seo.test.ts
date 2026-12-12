import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it("requires opt in and excludes workers.dev from indexing", async () => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://staging.example.workers.dev");
  vi.stubEnv("NEXT_PUBLIC_INDEXING", "enabled");
  expect((await import("../../app/_server/seo")).indexable).toBe(false);
});

it("uses an explicit production origin for canonical, social and robots metadata", async () => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://catalog.example.test");
  vi.stubEnv("NEXT_PUBLIC_INDEXING", "enabled");
  const { seo } = await import("../../app/_server/seo");
  expect(seo("Example", "Summary", "/apps/example", "cover")).toMatchObject({
    robots: { index: true, follow: true },
    alternates: { canonical: "https://catalog.example.test/apps/example" },
    openGraph: { images: ["https://catalog.example.test/media/cover"] },
  });
  expect((await import("../../app/robots")).default().sitemap).toBe(
    "https://catalog.example.test/sitemap.xml",
  );
});
