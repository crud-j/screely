import { expect, test } from "@playwright/test";

test("opens the Screely app and its health endpoint", async ({
  page,
  request,
}) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveTitle(
    "Screely — App discovery and design inspiration",
  );
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Discover apps on Screely",
  );
  await expect(
    page.getByRole("heading", { name: "App Store picks" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Explore the catalog" }),
  ).toHaveAttribute("href", "/apps");
  await expect(page.getByRole("article")).toHaveCount(6);
  await expect(page.getByRole("link", { name: "Browse apps" })).toHaveAttribute(
    "href",
    "/apps",
  );
  await expect(page.getByRole("link", { name: "Sign in" })).toHaveAttribute(
    "href",
    "/sign-in",
  );

  const health = await request.get("/health");
  await expect(health).toBeOK();
  expect(await health.json()).toEqual({ status: "ok" });
});

test("filters screenshots and navigates previews by keyboard", async ({
  page,
}) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const search = page.getByRole("searchbox");
  await page.getByRole("button", { name: "Travel", exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page.getByRole("article")).toContainText("Flighty");
  await page.getByRole("button", { name: "All apps" }).click();
  await expect(page.getByRole("article")).toHaveCount(10);
  await page.keyboard.press("/");
  await expect(search).toBeFocused();
  await search.fill("things calendar");
  await expect(
    page.getByRole("link", { name: "Search the catalog" }),
  ).toHaveAttribute("href", /^\/apps\?q=things(\+|%20)calendar$/);
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(
    page.getByRole("link", { name: /View Things 3/ }),
  ).toHaveAttribute("href", /^https:\/\/apps.apple.com\//);
  const first = page.getByRole("button", {
    name: "Preview Things 3 screenshot 1",
  });
  await first.click();
  const viewer = page.getByRole("dialog");
  await expect(viewer).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(viewer.getByRole("img")).toHaveAttribute(
    "alt",
    "Things 3 screenshot 2 — Today view with calendar events and tasks",
  );
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  await expect(first).toBeFocused();
  await search.fill("no-such-name");
  await page.getByRole("button", { name: "Reset filters" }).click();
  await expect(search).toHaveValue("");
  await expect(page.getByRole("button", { name: "Featured" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("keeps the gallery inside a phone viewport", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("article").first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await page
    .getByRole("button", { name: /Preview Duolingo.*screenshot 6/ })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Next screenshot" }).click();
  await expect(page.getByRole("dialog")).toContainText("1 / 6");
  await page.getByRole("button", { name: "Previous screenshot" }).click();
  await expect(page.getByRole("dialog")).toContainText("6 / 6");
  await page.getByRole("button", { name: "Close preview" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("plays the footer video only when motion is enabled", async ({ page }) => {
  const staticUrl = "/assets/screely-autumn-footer-still.webp";
  const videoRoute = "/footer-artwork/video";
  const animatedUrl = "/assets/screely-autumn-breeze-sway.mp4";
  const assetRequests: string[] = [];
  page.on("request", (request) => {
    assetRequests.push(new URL(request.url()).pathname);
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const stillResponse = page.waitForResponse((response) =>
    response.url().endsWith(staticUrl),
  );
  await page.goto("/", { waitUntil: "load" });
  expect((await stillResponse).ok()).toBe(true);

  const art = page.locator("footer > [aria-hidden=true]");
  const video = art.locator("video");
  await expect(art).toBeVisible();
  await expect(art).toHaveCSS(
    "background-image",
    `url("${new URL(staticUrl, page.url())}")`,
  );
  await expect(video).toHaveCount(0);
  expect(assetRequests).not.toContain(videoRoute);
  expect(assetRequests).not.toContain(animatedUrl);
  await expect(page.getByRole("link", { name: "Browse apps" })).toBeVisible();

  const animatedResponse = page.waitForResponse(
    (response) =>
      response.ok() &&
      (response.url().endsWith(videoRoute) ||
        response.url().endsWith(animatedUrl)),
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await art.scrollIntoViewIfNeeded();
  expect((await animatedResponse).ok()).toBe(true);
  await expect(video).toBeVisible();
  await expect(video).toHaveJSProperty("muted", true);
  await expect(video).toHaveJSProperty("loop", true);
  await expect(video).toHaveJSProperty("playsInline", true);
  await expect
    .poll(() =>
      video.evaluate((element) => (element as HTMLVideoElement).currentTime),
    )
    .toBeGreaterThan(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(video).toHaveCount(0);
  await expect(art).toBeVisible();
});
