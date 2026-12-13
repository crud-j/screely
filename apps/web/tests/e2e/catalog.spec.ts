import { expect, test } from "@playwright/test";

test("browses published apps without signing in", async ({ page, request }) => {
  test.skip(
    process.env.SCREELY_CATALOG_TEST !== "1",
    "Requires local catalog fixtures",
  );
  const api = new URL(process.env.SCREELY_API_URL ?? "http://127.0.0.1:8787");
  if (api.origin !== "http://127.0.0.1:8787") {
    throw new Error("Catalog fixtures require the local API");
  }

  await page.goto("/");
  await expect(
    page.getByRole("region", { name: "Introduction" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Open screen library" }).click();
  await page.getByRole("link", { name: "Browse apps" }).click();
  await expect(
    page.getByRole("heading", { name: "Application catalog" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("list", { name: "Catalog results" })
      .getByRole("heading", { level: 2 }),
  ).toHaveCount(20);
  await expect(page.getByText("Catalog QA Draft")).toHaveCount(0);
  await expect(page.getByText("Catalog QA Suspended")).toHaveCount(0);
  await expect(page.getByText("Catalog QA App 21")).toHaveCount(0);

  await page.getByRole("link", { name: "Next page" }).click();
  await expect(page).toHaveURL(/\/apps\?page=2$/);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(
    "Catalog QA App 21",
  );
  await expect(page.getByRole("link", { name: "Next page" })).toHaveCount(0);
  await page.getByRole("link", { name: "Previous page" }).click();

  await page.getByRole("link", { name: /Catalog QA App 01/ }).click();
  await expect(page).toHaveURL(/\/apps\/phase2-qa-app-01$/);
  await expect(
    page.getByRole("heading", { name: "Catalog QA App 01" }),
  ).toBeVisible();
  await expect(page).toHaveTitle("Catalog QA App 01 | Screely");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "A disposable catalog entry.",
  );
  await expect(
    page.getByText(
      "This published entry verifies the application detail page.",
    ),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "All apps" })).toHaveAttribute(
    "href",
    "/apps",
  );

  await page.goto("/categories");
  await page.getByLabel("Find category").fill("prod");
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("link", { name: "Productivity" }).click();
  await expect(
    page.getByRole("heading", { name: "Productivity" }),
  ).toBeVisible();
  await expect(page.getByLabel("category", { exact: true })).toHaveValue(
    "productivity",
  );
  await page.goto("/tags/offline");
  await expect(page.getByLabel("tag", { exact: true })).toHaveValue("offline");
  await page.goto("/apps");
  await page.getByLabel("Search apps").fill("Catalog QA App 21");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(
    "Catalog QA App 21",
  );
  const urls = await request.get(new URL("/api/v1/sitemap", api).toString());
  expect(urls.ok()).toBe(true);
  const entries = await urls.json();
  expect(entries).toContain("/apps/phase2-qa-app-01");
  expect(entries).not.toContain("/apps/phase2-qa-draft");
  expect(entries).not.toContain("/apps/phase2-qa-suspended");
  expect(await (await request.get("/robots.txt")).text()).toContain(
    "Disallow: /",
  );
  const invalidPage = await request.get(
    new URL("/api/v1/apps?page=0", api).toString(),
  );
  expect(invalidPage.status()).toBe(422);
  for (const slug of [
    "phase2-qa-draft",
    "phase2-qa-suspended",
    "phase2-qa-missing",
    "INVALID",
  ]) {
    const json = await request.get(
      new URL("/api/v1/apps/" + slug, api).toString(),
    );
    expect(json.status()).toBe(404);
    const html = await page.goto("/apps/" + slug);
    expect(html?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "App not found" }),
    ).toBeVisible();
  }
});
