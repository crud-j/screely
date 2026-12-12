import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { test, expect, type Page } from "@playwright/test";

test("a developer revises a rejected app before independent approval", async ({
  page,
  browser,
  request,
}) => {
  test.skip(
    process.env.SCREELY_SUBMISSION_TEST !== "1",
    "Requires local Supabase and API",
  );
  test.setTimeout(180000);
  page.setDefaultTimeout(12000);
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_LOCAL_SERVICE_ROLE_KEY;
  const api = process.env.SCREELY_API_URL;
  if (
    !key ||
    url !== "http://127.0.0.1:54321" ||
    api !== "http://127.0.0.1:8787"
  )
    throw new Error("Local fixtures only");
  const headers = {
    apikey: key,
    Authorization: "Bearer " + key,
    "Content-Type": "application/json",
  };
  const password = randomUUID() + "-A1!";
  const slug = "qa-" + randomUUID();
  const ids: string[] = [];
  function localSql(sql: string) {
    execFileSync("docker", [
      "exec",
      "supabase_db_screely",
      "psql",
      "-U",
      "postgres",
      "-v",
      "ON_ERROR_STOP=1",
      "-c",
      sql,
    ]);
  }
  async function account(target: Page) {
    const email = randomUUID() + "@example.test";
    const created = await fetch(url + "/auth/v1/admin/users", {
      method: "POST",
      headers,
      body: JSON.stringify({ email, password, email_confirm: true }),
    });
    expect(created.ok).toBe(true);
    const { id } = await created.json();
    if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error("Invalid fixture id");
    ids.push(id);
    await target.goto("/sign-in");
    await target.getByLabel("Email").fill(email);
    await target.getByLabel("Password").fill(password);
    await target.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(target).toHaveURL(/\/profile$/);
    return id;
  }
  const reviewer = await browser.newPage();
  try {
    expect((await request.get(api + "/api/v1/submissions")).status()).toBe(401);
    // Issue simultaneous requests directly so web retries cannot mask a busy API.
    const paths = [
      "/api/v1/apps",
      "/api/v1/terms",
      "/api/v1/sitemap",
      "/health/ready",
      "/api/v1/collections",
    ];
    const burst = await Promise.all(
      paths.map((path) => request.get(api + path)),
    );
    for (const result of burst) expect(result.status(), result.url()).toBe(200);
    const owner = await account(page);
    await page.goto("/submit");
    await expect(
      page.getByRole("alert").filter({ hasText: "required role" }),
    ).toBeVisible();
    const moderator = await account(reviewer);
    localSql(
      `INSERT INTO public.user_roles VALUES ('${owner}','developer'), ('${moderator}','moderator')`,
    );
    await reviewer.goto("/admin/publication");
    await reviewer.getByLabel("Type", { exact: true }).selectOption("tag");
    await reviewer.getByLabel("Slug").fill(slug);
    await reviewer.getByLabel("Label", { exact: true }).fill("Notebook test");
    await reviewer.getByRole("button", { name: "Save label" }).click();
    await expect(
      reviewer.getByText("tag / " + slug + " — Notebook test"),
    ).toBeVisible();
    await page.goto("/dashboard/developer");
    await page.getByLabel("Developer name").fill("Studio QA");
    await page.getByLabel(/Slug/).fill(slug);
    await page.getByLabel("Bio").fill("Small independent studio.");
    await page.getByRole("button", { name: "Save profile" }).click();
    await page.getByRole("link", { name: "Submit an app" }).click();
    await page.getByLabel("App name").fill("QA Notebook");
    for (const name of ["Productivity", "Offline", "Web", "Notebook test"])
      await page.getByRole("checkbox", { name, exact: true }).check();
    await page.getByLabel(/Slug/).fill(slug);
    await page.getByLabel("Summary").fill("Private notes.");
    await page.getByLabel("Description").fill("First attempt.");
    await page.getByLabel("Summary").fill("   ");
    await page.getByRole("button", { name: "Submit for review" }).click();
    await expect(page.getByText(/fill in all required fields/)).toBeVisible();
    await expect(page.getByLabel("Description")).toHaveValue("First attempt.");
    await page.getByLabel("Summary").fill("Private notes.");
    await page.getByRole("button", { name: "Submit for review" }).click();
    await expect(page.getByText("Pending review")).toBeVisible();
    await page.reload();
    await expect(page.getByText("First attempt.")).toBeVisible();
    expect((await request.get("/apps/" + slug)).status()).toBe(404);
    await reviewer.goto("/admin/submissions");
    const article = reviewer.getByRole("article").filter({ hasText: slug });
    await article.getByRole("button", { name: "Reject" }).click();
    await expect(
      article.getByText("Provide a reason for rejection."),
    ).toBeVisible();
    await article.getByLabel(/Feedback/).fill("Describe offline use.");
    await article.getByRole("button", { name: "Reject" }).click();
    await expect(article).toHaveCount(0);
    await page.reload();
    await expect(
      page.getByText("Feedback: Describe offline use."),
    ).toBeVisible();
    await page.getByText("Revise submission").click();
    await page.getByLabel("Description").fill("Works offline.");
    await page.getByRole("button", { name: "Resubmit for review" }).click();
    await expect(page.getByText("Pending review")).toBeVisible();
    await reviewer.reload();
    await expect(article.getByText("Works offline.")).toBeVisible();
    await article.getByRole("button", { name: "Approve" }).click();
    await expect(article).toHaveCount(0);
    await page.reload();
    await expect(page.getByText("Approved", { exact: true })).toBeVisible();
    await expect(page.getByText("Rejected", { exact: true })).toBeVisible();
    expect((await request.get("/developers/" + slug)).status()).toBe(404);
    expect((await request.get("/apps/" + slug)).status()).toBe(404);
    await page.getByRole("link", { name: "Manage screenshots" }).click();
    await expect(page).toHaveURL(/\/dashboard\/developer\/screenshots\?app=/);
    const mediaPage = page.url();
    const demo = await browser.newPage({
      viewport: { width: 640, height: 360 },
    });
    await demo.setContent("<h1>QA Notebook</h1><p>Works offline.</p>");
    const capture = await demo.screenshot();
    await demo.close();
    await page.getByLabel("Screenshot PNG").setInputFiles({
      name: "screen.png",
      mimeType: "image/png",
      buffer: capture,
    });
    await page.getByLabel("Alternative text").fill("Notebook on desktop");
    await page.getByLabel("Source").fill("Studio QA");
    await page.getByLabel("Platform").fill("Web");
    await page.getByLabel("Device").fill("Desktop");
    await page.getByRole("button", { name: "Upload screenshot" }).click();
    const image = page.getByAltText("Notebook on desktop");
    await expect(image).toBeVisible();
    const src = (await image.getAttribute("src"))!.split("?")[0];
    expect((await request.get(src)).status()).toBe(404);
    await expect
      .poll(() => image.evaluate((el) => (el as HTMLImageElement).naturalWidth))
      .toBe(320);
    await page.getByRole("button", { name: "Make primary" }).click();
    await expect(page.getByText(/· Primary/)).toBeVisible();
    await reviewer.goto("/admin/publication");
    await reviewer.getByRole("button", { name: "Publish app" }).click();
    await expect(reviewer.getByText("Changes saved.")).toBeVisible();
    expect((await request.get(src)).status()).toBe(404);
    await reviewer.getByRole("button", { name: "Approve screenshot" }).click();
    await expect(
      reviewer.getByRole("button", { name: "Approve screenshot" }),
    ).toHaveCount(0);
    const original = await request.get(src);
    expect(original.status()).toBe(200);
    expect((await original.body()).readUInt32BE(16)).toBe(640);
    await page.goto(
      "/apps?q=notebook&category=productivity&tag=offline&platform=web&sort=recent",
    );
    await page.getByRole("link", { name: /QA Notebook/ }).click();
    await expect(page.getByAltText("Notebook on desktop")).toBeVisible();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      new RegExp("/apps/" + slug + "$"),
    );
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      new RegExp(src + "$"),
    );
    const schema = await page
      .locator('script[type="application/ld+json"]')
      .textContent();
    expect(JSON.parse(schema ?? "{}")).toMatchObject({
      "@type": "SoftwareApplication",
      name: "QA Notebook",
    });
    await page.getByRole("button", { name: "Add to favorites" }).click();
    await expect(
      page.getByRole("button", { name: "Remove favorite" }),
    ).toBeVisible();
    await page.goto("/dashboard/favorites");
    await expect(page.getByText("QA Notebook")).toBeVisible();
    await page.getByRole("button", { name: "Remove favorite" }).click();
    await expect(page.getByText(/haven’t saved/)).toBeVisible();
    await reviewer.goto("/dashboard/favorites");
    await expect(reviewer.getByText("QA Notebook")).toHaveCount(0);
    await page.goto("/dashboard/collections");
    await page.getByLabel("Collection name").fill("Notebook picks");
    await page.getByRole("button", { name: "Create collection" }).click();
    await expect(page.getByText("Private", { exact: true })).toBeVisible();
    await page.goto("/apps/" + slug);
    await page.getByRole("button", { name: "Add to collection" }).click();
    await expect(page.getByText("Library updated.")).toBeVisible();
    await page.goto("/dashboard/collections");
    await expect(page.getByText("QA Notebook")).toBeVisible();
    await page.locator("article").getByText("Edit collection").click();
    await page.locator("article").getByLabel("Share publicly").check();
    await page.getByRole("button", { name: "Save changes" }).click();
    const publicPath = await page
      .getByText("View public collection")
      .getAttribute("href");
    expect((await request.get(publicPath!)).status()).toBe(200);
    await page.goto(mediaPage);
    await expect(page.getByText(/APPROVED ·/)).toBeVisible();
    await page.getByRole("button", { name: "Hide", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Show", exact: true }),
    ).toBeVisible();
    expect((await request.get(src)).status()).toBe(404);
    await page.getByRole("button", { name: "Remove image" }).click();
    await expect(page.getByText("No screenshots yet.")).toBeVisible();
    await page.context().clearCookies();
    await page.goto("/apps/" + slug);
    await page.getByRole("link", { name: "By " + slug }).click();
    await expect(
      page.getByRole("heading", { name: "Studio QA" }),
    ).toBeVisible();
    const profile = await request.get(api + "/api/v1/developers/" + slug);
    expect(await profile.json()).toEqual({
      slug,
      name: "Studio QA",
      bio: "Small independent studio.",
    });
  } finally {
    await reviewer.close();
    localSql(`DELETE FROM public.apps WHERE slug='${slug}' AND developer_slug='${slug}';
DELETE FROM public.developer_profiles WHERE slug='${slug}';
DELETE FROM discovery.terms WHERE kind='tag' AND slug='${slug}'`);
    for (const id of ids) {
      const removed = await fetch(url + "/auth/v1/admin/users/" + id, {
        method: "DELETE",
        headers,
      });
      expect(removed.ok).toBe(true);
    }
  }
});
