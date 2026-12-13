import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

for (const width of [390, 768, 1440]) {
  test(`public pricing shows all three reserved terms at ${width}px`, async ({
    page,
  }) => {
    // This read-only check also runs against either deployed development target.
    // The mutating journey below always requires the isolated local fixtures.
    const target = process.env.SCREELY_PRICING_TARGET;
    test.skip(
      process.env.SCREELY_SPONSOR_TEST !== "1" && !target,
      "Requires pricing data",
    );
    const origin =
      target === "staging"
        ? "https://screely-web-staging.screely-staging.workers.dev"
        : target === "localhost"
          ? "http://localhost:3000"
          : "";
    await page.setViewportSize({ width, height: 844 });
    for (const theme of ["dark", "light"]) {
      await page.goto(origin + (theme === "dark" ? "/" : "/#discover"));
      const pricing = page
        .getByRole("navigation", { name: "Main navigation" })
        .getByRole("link", { name: "Pricing" });
      await expect(pricing).toHaveAttribute(
        "href",
        theme === "dark" ? "/pricing?theme=dark" : "/pricing",
      );
      await expect(pricing).toBeInViewport();
      await pricing.click();
      await expect(
        page.locator('[data-theme="' + theme + '"] main'),
      ).toBeVisible();
      await expect(page.getByText(/Simulated payments only/)).toBeVisible();
      await expect(
        page.getByText(/one calendar month.*Renew manually/),
      ).toBeVisible();
      const cards = page.getByRole("article");
      await expect(cards).toHaveCount(3);
      for (const [name, price, weight] of [
        ["Silver", 19, 1],
        ["Gold", 49, 2],
        ["Diamond", 99, 4],
      ] as const) {
        const card = cards.filter({
          has: page.getByRole("heading", { name, exact: true }),
        });
        await expect(card).toContainText(`$${price} USD / reserved month`);
        await expect(card).toContainText(`Rotation weight ${weight}×`);
        const benefits = card.getByRole("list", {
          name: `Included with ${name}`,
        });
        await expect(benefits.getByRole("listitem")).toHaveText([
          weight === 1
            ? "Standard rotation weight"
            : `${weight}× Silver’s chance to appear first`,
          "First-page catalog rotation",
          "Your own headline",
          "One approved app screenshot",
          "Impressions, clicks and click rate",
          "7-day priority renewal window",
        ]);
        const heading = await card.getByRole("heading").boundingBox();
        const amount = await card
          .getByText(`$${price}`, { exact: true })
          .boundingBox();
        expect(amount!.y).toBeGreaterThanOrEqual(heading!.y + heading!.height);
      }
      await expect(
        page.getByText(/No plan guarantees a position/),
      ).toBeVisible();
      await expect(
        page.getByText(/within 24 hours of reserving/),
      ).toBeVisible();
      expect(
        await page.locator("body").evaluate((body) => body.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
    await page.getByRole("link", { name: "Choose a verified app" }).click();
    await expect(
      page.getByRole("heading", { name: "Sign in to Screely" }),
    ).toBeVisible();
  });
}

test("sponsors an app from review through a simulated refund", async ({
  page,
  browser,
  request,
}) => {
  test.skip(process.env.SCREELY_SPONSOR_TEST !== "1", "Local Supabase only");
  test.setTimeout(240000);
  page.setDefaultTimeout(20000);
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
  const admin = await browser.newPage();
  const guest = await browser.newPage();
  try {
    expect((await request.get(api + "/api/v1/claims")).status()).toBe(401);
    const owner = await account(page),
      mod = await account(reviewer),
      manager = await account(admin);
    sql(`INSERT INTO public.user_roles VALUES ('${owner}','developer'),('${mod}','moderator'),('${manager}','administrator');
INSERT INTO public.developer_profiles VALUES ('${slug}','${owner}','Ownership QA','Studio');
INSERT INTO public.apps(slug,name,summary,description,status,published_at) VALUES ('${slug}','QA Sponsorship','Summary','Body','PUBLISHED',now());`);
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
    await reviewer.getByRole("button", { name: "Approve screenshot" }).click();
    await expect(
      reviewer.getByRole("button", { name: "Approve screenshot" }),
    ).toHaveCount(0);
    await page.goto("/dashboard/sponsorships/new?app=" + slug);
    await page
      .getByLabel("Monthly plan")
      .selectOption({ label: "Gold · $49 USD" });
    await page.getByLabel("Promotional headline").fill("Save ideas on the go");
    await page.getByRole("radio").check();
    await page.getByRole("button", { name: "Submit card for review" }).click();
    await expect(page.getByText("PENDING", { exact: true })).toBeVisible();
    const detail = page.url();
    await reviewer.goto("/admin/sponsorships");
    await reviewer.getByRole("button", { name: "Approve card" }).click();
    await expect(
      reviewer.getByRole("button", { name: "Approve card" }),
    ).toHaveCount(0);
    await page.reload();
    const date = new Date(Date.now() + 86400000);
    const localDate = new Date(+date - date.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    await page.getByLabel("Start in your local time").fill(localDate);
    await page.getByRole("button", { name: "Reserve dates" }).click();
    await page.getByRole("link", { name: "Test checkout" }).click();
    await expect(page.getByText(/Simulated payments only/)).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Polar|hosted/i }),
    ).toHaveCount(0);
    await page
      .getByRole("button", { name: "Submit simulated payment" })
      .click();
    await expect(page.getByText(/Order .*PROCESSING/)).toBeVisible();
    await expect(page.getByText(/Simulated payments only/)).toBeVisible();
    await expect(
      page.getByRole("link", { name: /resume|checkout/i }),
    ).toHaveCount(0);
    await admin.goto("/admin/payments");
    await expect(admin.getByText(/Simulated payments only/)).toBeVisible();
    await admin.getByRole("button", { name: "Decline payment" }).click();
    await expect(admin.getByText(/DECLINED/)).toBeVisible();
    await page.reload();
    await page.getByRole("link", { name: "Retry payment" }).click();
    await page
      .getByRole("button", { name: "Submit simulated payment" })
      .click();
    await expect(page.getByText(/Order .*PROCESSING/)).toBeVisible();
    await admin.reload();
    await admin.getByRole("button", { name: "Confirm payment" }).click();
    await expect(admin.getByText(/USD · PAID/)).toBeVisible();
    const tick = await request.get(
      api + "/cdn-cgi/handler/scheduled?cron=*/5+*+*+*+*",
    );
    expect(tick.status()).toBe(200);
    await expect
      .poll(
        () =>
          execFileSync(
            "docker",
            [
              "exec",
              "supabase_db_screely",
              "psql",
              "-U",
              "postgres",
              "-Atc",
              `SELECT count(*) FROM sponsorship.email_logs l JOIN sponsorship.notifications n ON n.id=l.notice
        JOIN sponsorship.sponsorship_placements p ON p.id=n.placement
        JOIN sponsorship.sponsorships c ON p.campaign=c.id
        WHERE c.developer='${slug}' AND n.kind='paid' AND l.provider_id LIKE 'capture-%'`,
            ],
            { encoding: "utf8" },
          ).trim(),
        { timeout: 30000 },
      )
      .toBe("1");
    await page.goto("/dashboard/notifications");
    await expect(page.getByText(/Payment confirmed/)).toBeVisible();
    await page.getByRole("button", { name: "Mark as read" }).first().click();
    await expect(
      page.getByRole("button", { name: "Mark as read" }),
    ).toHaveCount(2);
    sql(`UPDATE sponsorship.sponsorship_placements SET starts=now()-interval '1 day',ends=now()+interval '29 days'
      WHERE campaign IN (SELECT id FROM sponsorship.sponsorships WHERE developer='${slug}') AND status='PAID'`);
    await guest.goto("/apps");
    const sponsored = guest.getByRole("region", { name: "Sponsored apps" });
    await expect(sponsored.getByText("Save ideas on the go")).toBeVisible({
      timeout: 15000,
    });
    await sponsored.scrollIntoViewIfNeeded();
    await guest.waitForTimeout(1450);
    await sponsored.getByRole("link").focus();
    await guest.keyboard.press("Enter");
    await expect(guest).toHaveURL(new RegExp("/apps/" + slug + "$"));
    await page.goto(detail);
    await expect(page.getByText("100.00%")).toBeVisible();
    await page.getByText("Edit promotion", { exact: true }).click();
    await page.getByLabel("Promotional headline").fill("Awaiting review");
    await page.getByRole("button", { name: "Submit card for review" }).click();
    await expect(page.getByText("PENDING", { exact: true })).toBeVisible();
    await guest.goto("/apps");
    await expect(sponsored.getByText("Save ideas on the go")).toBeVisible();
    await guest.goto("/apps?q=QA");
    await expect(sponsored).toHaveCount(0);
    await admin.getByText("Issue full refund").click();
    await admin.getByLabel("Reason").fill("Fixture refund");
    await admin.getByRole("button", { name: "Refund and release now" }).click();
    await expect(admin.getByText(/REFUNDED/)).toBeVisible();
    const after = await request.get(api + "/api/v1/sponsored-apps");
    expect(after.status()).toBe(200);
    expect(await after.json()).toEqual([]);
    await page.goto(mediaPage);
    await page
      .getByRole("button", { name: "Remove image" })
      .click({ timeout: 15000 });
    await expect(page.getByText("No screenshots yet.")).toBeVisible();
  } finally {
    await Promise.all([reviewer.close(), admin.close(), guest.close()]);
    sql(`BEGIN;
CREATE TEMP TABLE qa_campaigns ON COMMIT DROP AS SELECT id FROM sponsorship.sponsorships WHERE developer='${slug}';
CREATE TEMP TABLE qa_terms ON COMMIT DROP AS SELECT id FROM sponsorship.sponsorship_placements WHERE campaign IN (SELECT id FROM qa_campaigns);
CREATE TEMP TABLE qa_attempts ON COMMIT DROP AS SELECT id FROM sponsorship.payments WHERE order_id IN (SELECT id FROM sponsorship.sponsorship_orders WHERE placement IN (SELECT id FROM qa_terms));
DELETE FROM sponsorship.sponsorship_events WHERE campaign IN (SELECT id FROM qa_campaigns);
DELETE FROM sponsorship.delivery_events WHERE provider_id IN (SELECT provider_id FROM sponsorship.email_logs WHERE notice IN (SELECT id FROM sponsorship.notifications WHERE placement IN (SELECT id FROM qa_terms)));
DELETE FROM sponsorship.email_logs WHERE notice IN (SELECT id FROM sponsorship.notifications WHERE placement IN (SELECT id FROM qa_terms));
DELETE FROM sponsorship.notifications WHERE placement IN (SELECT id FROM qa_terms);
DELETE FROM sponsorship.refunds WHERE payment IN (SELECT id FROM qa_attempts);
DELETE FROM sponsorship.entitlements WHERE placement IN (SELECT id FROM qa_terms);
DELETE FROM sponsorship.subscriptions WHERE campaign IN (SELECT id FROM qa_campaigns);
DELETE FROM sponsorship.payment_events WHERE attempt IN (SELECT id FROM qa_attempts);
DELETE FROM sponsorship.simulated_events WHERE attempt IN (SELECT id FROM qa_attempts);
DELETE FROM sponsorship.payments WHERE id IN (SELECT id FROM qa_attempts);
DELETE FROM sponsorship.sponsorship_orders WHERE placement IN (SELECT id FROM qa_terms);
DELETE FROM sponsorship.sponsorship_placements WHERE id IN (SELECT id FROM qa_terms);
DELETE FROM sponsorship.sponsorships WHERE id IN (SELECT id FROM qa_campaigns);
DELETE FROM public.apps WHERE slug='${slug}';
DELETE FROM public.developer_profiles WHERE slug='${slug}';
COMMIT;`);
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
