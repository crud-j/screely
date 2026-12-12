import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("Supabase sign-in returns only the signed-in account profile", async ({
  page,
}) => {
  test.skip(
    process.env.SCREELY_IDENTITY_TEST !== "1",
    "Requires the local identity stack",
  );

  const supabase = new URL(
    process.env.SUPABASE_URL ?? "http://127.0.0.1:54321",
  );
  const api = new URL(process.env.SCREELY_API_URL ?? "http://127.0.0.1:8787");
  const serviceKey = process.env.SUPABASE_LOCAL_SERVICE_ROLE_KEY;
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (
    supabase.origin !== "http://127.0.0.1:54321" ||
    api.hostname !== "127.0.0.1"
  ) {
    throw new Error(
      "Identity fixtures require the local Supabase stack and API",
    );
  }
  if (!serviceKey || !publishableKey) {
    throw new Error("Set the local Supabase test credentials");
  }

  const adminHeaders = {
    apikey: serviceKey,
    Authorization: "Bearer " + serviceKey,
    "Content-Type": "application/json",
  };
  const created: string[] = [];
  const password = randomUUID() + "-A1!";
  const emails = [
    randomUUID() + "@example.test",
    randomUUID() + "@example.test",
  ];

  try {
    for (const email of emails) {
      const response = await fetch(new URL("/auth/v1/admin/users", supabase), {
        method: "POST",
        headers: adminHeaders,
        body: JSON.stringify({ email, password, email_confirm: true }),
      });
      expect(response.ok).toBe(true);
      const user: { id: string } = await response.json();
      created.push(user.id);
    }

    const target = new URL("/api/v1/users/me", api);
    expect((await fetch(target)).status).toBe(401);
    expect(
      (await fetch(target, { headers: { Authorization: "Bearer invalid" } }))
        .status,
    ).toBe(401);

    await page.goto("/sign-in");
    await page.getByLabel("Email").fill(emails[0]);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Your profile" }),
    ).toBeVisible();
    await expect(page.getByText(created[0], { exact: true })).toBeVisible();
    await expect(page.getByText(created[1], { exact: true })).toHaveCount(0);

    const signIn = await fetch(
      new URL("/auth/v1/token?grant_type=password", supabase),
      {
        method: "POST",
        headers: { apikey: publishableKey, "Content-Type": "application/json" },
        body: JSON.stringify({ email: emails[0], password }),
      },
    );
    expect(signIn.ok).toBe(true);
    const { access_token: token }: { access_token: string } =
      await signIn.json();
    const userHeaders = {
      apikey: publishableKey,
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    };
    const profiles = await fetch(
      new URL("/rest/v1/profiles?select=id", supabase),
      {
        headers: userHeaders,
      },
    );
    expect(profiles.status).toBe(200);
    expect(await profiles.json()).toEqual([{ id: created[0] }]);

    const privilege = await fetch(new URL("/rest/v1/user_roles", supabase), {
      method: "POST",
      headers: userHeaders,
      body: JSON.stringify({ user_id: created[0], role: "administrator" }),
    });
    expect([401, 403]).toContain(privilege.status);
  } finally {
    for (const id of created) {
      await fetch(new URL("/auth/v1/admin/users/" + id, supabase), {
        method: "DELETE",
        headers: adminHeaders,
      });
    }
  }
});
