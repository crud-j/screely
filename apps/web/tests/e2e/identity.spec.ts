import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";

test("Supabase sign-in persists the owner profile until sign-out", async ({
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

    await page.goto("/profile");
    await expect(page).toHaveURL(/\/sign-in$/);
    await page.getByLabel("Email").fill(emails[0]);
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(
      page.getByRole("heading", { name: "Your profile" }),
    ).toBeVisible();
    await expect(page.getByText(created[0], { exact: true })).toBeVisible();
    await expect(page.getByText(created[1], { exact: true })).toHaveCount(0);

    const profileReload = await page.reload();
    expect(profileReload?.headers()["cache-control"]).toContain("no-store");
    await expect(page.getByText(created[0], { exact: true })).toBeVisible();

    const accessCookie = "__Host-screely-access";
    const refreshCookie = "__Host-screely-refresh";
    const browser = page.context();
    const initialCookies = await browser.cookies();
    for (const name of [accessCookie, refreshCookie]) {
      const cookie = initialCookies.find((entry) => entry.name === name);
      expect({
        httpOnly: cookie?.httpOnly,
        secure: cookie?.secure,
        sameSite: cookie?.sameSite,
        persistent: (cookie?.expires ?? -1) > 0,
      }).toEqual({
        httpOnly: true,
        secure: true,
        sameSite: "Lax",
        persistent: true,
      });
    }
    await browser.clearCookies({ name: accessCookie });
    await page.reload();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText(created[0], { exact: true })).toBeVisible();
    const renewed = await browser.cookies();
    const rotatedToken = renewed.find(
      (entry) => entry.name === refreshCookie,
    )?.value;
    expect(Boolean(rotatedToken)).toBe(true);
    expect(
      rotatedToken !==
        initialCookies.find((entry) => entry.name === refreshCookie)?.value,
    ).toBe(true);

    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await expect(page).toHaveURL(/\/sign-in$/);
    expect(
      (await browser.cookies()).filter(({ name }) =>
        [accessCookie, refreshCookie].includes(name),
      ).length,
    ).toBe(0);
    await page.goto("/profile");
    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(page.getByText(created[0], { exact: true })).toHaveCount(0);

    const afterLogout = await fetch(
      new URL("/auth/v1/token?grant_type=refresh_token", supabase),
      {
        method: "POST",
        headers: { apikey: publishableKey, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: rotatedToken }),
      },
    );
    expect([400, 401]).toContain(afterLogout.status);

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
