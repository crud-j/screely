import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

test("only independent review grants app ownership", async ({
  page,
  browser,
  request,
}) => {
  test.skip(process.env.SCREELY_OWNERSHIP_TEST !== "1", "Local Supabase only");
  test.setTimeout(150000);
  const url = process.env.SUPABASE_URL,
    key = process.env.SUPABASE_LOCAL_SERVICE_ROLE_KEY,
    api = process.env.SCREELY_API_URL;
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
  const slug = "owner-" + randomUUID(),
    ids: string[] = [];
  const reviewer = await browser.newPage({
    viewport: { width: 390, height: 844 },
  });
  function sql(statement: string) {
    execFileSync("docker", [
      "exec",
      "supabase_db_screely",
      "psql",
      "-U",
      "postgres",
      "-v",
      "ON_ERROR_STOP=1",
      "-c",
      statement,
    ]);
  }
  async function account(target: Page) {
    const email = randomUUID() + "@example.test",
      password = randomUUID() + "-A1!";
    const r = await fetch(url + "/auth/v1/admin/users", {
      method: "POST",
      headers,
      body: JSON.stringify({ email, password, email_confirm: true }),
    });
    expect(r.ok).toBe(true);
    const { id } = await r.json();
    if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error("Invalid fixture ID");
    ids.push(id);
    await target.goto("/sign-in");
    await target.getByLabel("Email").fill(email);
    await target.getByLabel("Password").fill(password);
    await target.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(target).toHaveURL(/\/profile$/, { timeout: 20000 });
    return id;
  }
  try {
    expect((await request.get(api + "/api/v1/claims")).status()).toBe(401);
    const owner = await account(page),
      mod = await account(reviewer);
    sql(`INSERT INTO public.user_roles VALUES ('${owner}','developer'),('${mod}','moderator');
INSERT INTO public.developer_profiles VALUES ('${slug}','${owner}','Ownership QA','Studio');
INSERT INTO public.apps(slug,name,summary,description,status,published_at) VALUES ('${slug}','QA Claim','Summary','Body','PUBLISHED',now());`);
    await page.goto("/apps/" + slug);
    await page.getByRole("link", { name: "Claim this app" }).click();
    await page.getByRole("button", { name: "Start ownership check" }).click();
    await page
      .getByLabel("Evidence reference")
      .fill("Fixture publisher confirmation for " + slug);
    await page.getByRole("button", { name: "Send evidence" }).click();
    await page.getByRole("button", { name: "Submit claim" }).click();
    await expect(page.getByText("In review", { exact: true })).toBeVisible();
    await page.goto("/apps/" + slug);
    await expect(page.getByText("Claim this app")).toBeVisible();
    await reviewer.goto("/admin/claims");
    const card = reviewer.locator("article").filter({ hasText: slug });
    await card.getByRole("checkbox").check();
    await card
      .getByLabel("Feedback for the developer")
      .fill("Confirmed with the publisher");
    await card.getByRole("button", { name: "Approve ownership" }).click();
    await expect(card).toHaveCount(0);
    await page.goto("/dashboard/developer/apps");
    await expect(page.getByText("Verified owner")).toBeVisible();
    await page.getByRole("link", { name: "Screenshots", exact: true }).click();
    await expect(page.getByText("No screenshots yet.")).toBeVisible();
    await page.goto("/apps/" + slug);
    await expect(page.getByText("Claim this app")).toHaveCount(0);
    await expect(page.getByText("By " + slug)).toBeVisible();
  } finally {
    await reviewer.close();
    sql(
      `DELETE FROM public.apps WHERE slug='${slug}';DELETE FROM public.developer_profiles WHERE slug='${slug}'`,
    );
    for (const id of ids)
      expect(
        (
          await fetch(url + "/auth/v1/admin/users/" + id, {
            method: "DELETE",
            headers,
          })
        ).ok,
      ).toBe(true);
  }
});
