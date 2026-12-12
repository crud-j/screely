import { expect, test } from "@playwright/test";

test("opens the Screely app and its health endpoint", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Screely" })).toBeVisible();

  const health = await request.get("/health");
  await expect(health).toBeOK();
  expect(await health.json()).toEqual({ status: "ok" });
});
