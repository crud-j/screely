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
  test.setTimeout(90000);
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
    const owner = await account(page);
    await page.goto("/submit");
    await expect(
      page.getByRole("alert").filter({ hasText: "required role" }),
    ).toBeVisible();
    const moderator = await account(reviewer);
    localSql(
      `INSERT INTO public.user_roles VALUES ('${owner}','developer'), ('${moderator}','moderator')`,
    );
    await page.goto("/dashboard/developer");
    await page.getByLabel("Developer name").fill("Studio QA");
    await page.getByLabel(/Slug/).fill(slug);
    await page.getByLabel("Bio").fill("Small independent studio.");
    await page.getByRole("button", { name: "Save profile" }).click();
    await page.getByRole("link", { name: "Submit an app" }).click();
    await page.getByLabel("App name").fill("QA Notebook");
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
    localSql(
      `UPDATE public.apps SET status='PUBLISHED' WHERE slug='${slug}' AND status='APPROVED'`,
    );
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
DELETE FROM public.developer_profiles WHERE slug='${slug}'`);
    for (const id of ids) {
      const removed = await fetch(url + "/auth/v1/admin/users/" + id, {
        method: "DELETE",
        headers,
      });
      expect(removed.ok).toBe(true);
    }
  }
});
