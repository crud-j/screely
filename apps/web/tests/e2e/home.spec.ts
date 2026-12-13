import { expect, test, type Page } from "@playwright/test";

const pull = (page: Page) =>
  page.getByRole("button", { name: "Open screen library", exact: true });
const panel = (page: Page, name: string) =>
  page.getByRole("region", { name, exact: true });
const libraryLogo = (page: Page) =>
  panel(page, "Screen library").getByRole("link", {
    name: "Screely",
    exact: true,
  });
const search = (page: Page) =>
  page.getByRole("searchbox", { name: "Search apps, colors, or styles" });

async function visitIntroduction(page: Page) {
  await page.goto("/");
  // The panel takes focus once the zipper and keyboard listeners are ready.
  await expect(panel(page, "Introduction")).toBeFocused();
}

async function settled(page: Page, open: boolean) {
  const control = page.locator('button[aria-controls="discover"]');
  const library = page.locator('[aria-label="Screen library"]');
  const aperture = library.locator("..");
  await expect(control).toHaveAttribute("aria-expanded", String(open));
  if (open) {
    await expect(control).toBeHidden();
    await expect(page.locator("svg:has(#fold-edge)")).toBeHidden();
    await expect(pull(page)).toHaveCount(0);
    await expect(aperture).toHaveCSS("clip-path", "none");
    await expect(libraryLogo(page)).toBeVisible();
  } else {
    await expect(pull(page)).toBeInViewport({ ratio: 0.999 });
    await expect(library).toHaveCSS("opacity", "0");
    await expect(aperture).toHaveCSS("clip-path", /^path\(/);
    await expect
      .poll(async () => (await page.locator("#top").boundingBox())?.x)
      .toBe(0);
  }
  await expect(page.locator('[aria-label="Introduction"]')).toHaveCSS(
    "opacity",
    open ? "0" : "1",
  );
}

test("opens the Screely app, catalog links and health endpoint", async ({
  page,
  request,
}) => {
  await visitIntroduction(page);
  await expect(page).toHaveTitle(
    "Screely — App discovery and design inspiration",
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(
    "App design, up close.",
  );
  await expect(page.getByRole("link", { name: "Sign in" })).toHaveAttribute(
    "href",
    "/sign-in",
  );
  await expect(
    page.getByRole("link", { name: "Collections", exact: true }),
  ).toHaveAttribute("href", "/collections");
  await expect(panel(page, "Introduction").locator("footer nav")).toHaveCount(
    0,
  );
  await expect(search(page)).toHaveCount(0);
  const discover = page.getByRole("link", { name: "Discover" });
  await expect(discover).toHaveAttribute("href", "#discover");
  await discover.click();
  await settled(page, true);
  await expect(page.getByRole("link", { name: "Browse apps" })).toHaveAttribute(
    "href",
    "/apps",
  );
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(
    "Screen library",
  );
  await expect(
    page.getByRole("link", { name: "Explore the catalog" }),
  ).toHaveAttribute("href", "/apps");
  await expect(page.getByRole("article")).toHaveCount(10);
  await expect(page.getByRole("article").first()).toContainText("Headspace");
  await page.setViewportSize({ width: 390, height: 844 });
  await libraryLogo(page).click();
  await settled(page, false);
  await expect(page.locator("#fold-edge")).toHaveAttribute("d", / 20 422 C/);
  await expect(
    page.locator('[aria-label="Screen library"]').locator(".."),
  ).toHaveCSS("clip-path", /20 422/);
  expect(new URL(page.url()).hash).toBe("");
  await pull(page).click();
  await settled(page, true);
  await expect(panel(page, "Screen library")).toHaveCSS(
    "background-color",
    "rgb(250, 239, 221)",
  );
  const health = await request.get("/health");
  await expect(health).toBeOK();
  expect(await health.json()).toEqual({ status: "ok" });
});

test("drags without reflow, snaps to the nearer side and keeps both scroll positions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await visitIntroduction(page);
  const intro = panel(page, "Introduction");
  const library = panel(page, "Screen library");
  const move = async (x: number) => {
    const box = (await pull(page).boundingBox())!;
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 9 });
  };
  await intro.evaluate((el) => (el.scrollTop = 360));
  await move(380);
  await page.mouse.up();
  await settled(page, false);
  const title = page.locator("#discover h1");
  const before = await title.boundingBox();
  const edge = page.locator("#fold-edge");
  const closed = await edge.getAttribute("d");
  await move(730);
  await expect
    .poll(async () => (await pull(page).boundingBox())!.x)
    .toBeGreaterThan(640);
  await expect(edge).toHaveAttribute("d", /^M.+ C.+ C.+/);
  expect(await edge.getAttribute("d")).not.toBe(closed);
  expect((await page.locator("#top").boundingBox())!.x).toBeGreaterThan(100);
  expect(await title.boundingBox()).toEqual(before);
  await page.mouse.move(1439, 450, { steps: 6 });
  await page.mouse.up();
  await settled(page, true);
  await page.getByRole("button", { name: "Productivity", exact: true }).click();
  await search(page).fill("blue");
  await library.evaluate((el) => (el.scrollTop = 300));
  await libraryLogo(page).click();
  await settled(page, false);
  expect(await intro.evaluate((el) => el.scrollTop)).toBe(360);
  await pull(page).press("ArrowRight");
  await settled(page, true);
  await expect(search(page)).toHaveValue("blue");
  await expect(
    page.getByRole("button", { name: "Productivity", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(await library.evaluate((el) => el.scrollTop)).toBe(300);
  await libraryLogo(page).press("Escape");
  await settled(page, false);
});

test("opens search with slash, filters, and navigates previews by keyboard", async ({
  page,
}) => {
  await visitIntroduction(page);
  await page.keyboard.press("/");
  await expect(search(page)).toBeFocused();
  await page.getByRole("button", { name: "Travel", exact: true }).click();
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page.getByRole("article")).toContainText("Flighty");
  await page
    .getByRole("combobox", { name: "More categories" })
    .selectOption("Featured");
  await expect(page.getByRole("article")).toHaveCount(6);
  await page.getByRole("button", { name: "All apps" }).click();
  await search(page).fill("things calendar");
  await search(page).press("Enter");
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
  await search(page).fill("no-such-name");
  await page.getByRole("button", { name: "Reset filters" }).click();
  await expect(search(page)).toHaveValue("");
  await expect(page.getByRole("article")).toHaveCount(10);
});

for (const blocked of [false, true]) {
  test(`switches layouts and saves device bookmarks with storage ${blocked ? "blocked" : "enabled"}`, async ({
    page,
  }) => {
    if (blocked)
      await page.addInitScript(() => {
        Object.defineProperty(window, "localStorage", {
          get() {
            throw new Error("storage disabled");
          },
        });
      });
    await page.goto("/#discover");
    await settled(page, true);
    const shots = page
      .getByRole("article")
      .first()
      .getByRole("button", { name: /^Preview / });
    await expect(shots).toHaveCount(3);
    await page.getByRole("button", { name: "List view" }).click();
    await expect(shots).toHaveCount(6);
    await page.getByRole("button", { name: "Grid view" }).click();
    await expect(shots).toHaveCount(3);
    const bookmark = page.getByRole("button", { name: /Bookmark Headspace/ });
    await bookmark.click();
    if (!blocked) await page.reload();
    await expect(bookmark).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Saved (1)" }).click();
    await expect(page.getByRole("article")).toHaveCount(1);
    await expect(
      page.getByText(
        blocked ? /in this tab until you reload/ : /saved on this device/,
      ),
    ).toBeVisible();
    await bookmark.click();
    await expect(page.getByText("No saved apps yet")).toBeVisible();
  });
}

for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  test(`matches the logo and favicon to the active panel at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const brand = page.getByRole("link", { name: "Screely", exact: true });
    const favicon = page.locator('head link[rel="icon"]');
    async function checkBrand(variant: "Electric-Blue" | "Indigo") {
      const url = `/assets/icons/Screely-${variant}-160.png`;
      const logo = brand.locator("img");
      await expect(logo).toHaveAttribute("src", url);
      await expect(logo).toHaveJSProperty("naturalWidth", 160);
      await expect(logo).toBeInViewport({ ratio: 1 });
      await expect(favicon).toHaveAttribute("href", url);
    }

    await page.goto("/#discover");
    await checkBrand("Indigo");
    await brand.click();
    await checkBrand("Electric-Blue");
    await pull(page).click();
    await checkBrand("Indigo");
  });

  test(`reveals and reverses the design carousel at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await visitIntroduction(page);
    const intro = page.getByRole("heading", { level: 1 });
    const next = page.getByRole("button", { name: "Next design" });
    const home = panel(page, "Introduction");
    await expect(intro).toBeInViewport();
    await expect(next).toBeHidden();
    await expect(home).toHaveCSS("background-color", "rgb(0, 0, 0)");
    await page.getByRole("link", { name: "How it works" }).click();
    const imagery = home.getByRole("button", { name: "Imagery" });
    await expect(imagery).toBeInViewport();
    await imagery.click();
    await expect(home.getByText(/The sky shows/)).toBeInViewport();
    await expect(intro).toBeHidden();
    await expect(next).toBeHidden();
    const weather = home.locator('[data-slot="0"] [data-screen="weather"]');
    await expect(weather).toBeInViewport({ ratio: 0.98 });
    await expect
      .poll(async () => {
        const box = await weather.boundingBox();
        return box && Math.round((box.height / box.width) * 100);
      })
      .toBe(210);
    await home.getByRole("link", { name: "Compare screens" }).press("Enter");
    await expect(next).toBeInViewport();
    await expect(imagery).toBeHidden();
    const images = home.locator("[data-slot] img");
    await expect(images).toHaveCount(5);
    await expect
      .poll(() =>
        images.evaluateAll((nodes) =>
          nodes.every(
            (node) =>
              node instanceof HTMLImageElement &&
              node.naturalWidth > 800 &&
              node.src.includes("/assets/story/"),
          ),
        ),
      )
      .toBe(true);
    await expect(home.locator('img[src^="/assets/hero/"]')).toHaveCount(0);
    await next.click();
    await expect(
      home.getByRole("img", { name: /Apple Books audiobook/ }),
    ).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(
      home.getByRole("img", { name: /Cupertino forecast/ }),
    ).toBeVisible();
    await home.getByRole("button", { name: "Previous design" }).click();
    await expect(
      home.getByRole("img", { name: /AllTrails guided/ }),
    ).toBeVisible();
    await home.getByRole("button", { name: "Dark mode" }).click();
    await expect(
      home.getByRole("img", { name: /Activity rings/ }),
    ).toBeVisible();
    await home.evaluate((el) => (el.scrollTop = el.scrollHeight));
    const credits = home.locator("footer > div");
    await expect(credits).toBeInViewport();
    await expect(credits).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(credits).toHaveCSS("background-image", "none");
    const art = home.locator('img[src$="bg-dark.gif"]');
    await expect
      .poll(async () => {
        const image = (await art.boundingBox())!;
        const row = (await credits.boundingBox())!;
        return Math.max(
          Math.abs(image.x - row.x),
          Math.abs(image.x),
          Math.abs(image.x + image.width - width),
          Math.abs(image.y + image.height - height),
          Math.abs(row.y + row.height - height),
        );
      })
      .toBeLessThan(1);
    await page.getByRole("link", { name: /Back to top/ }).click();
    await expect(intro).toBeInViewport();
    await expect(next).toBeHidden();
    await expect(home).toHaveCSS("background-color", "rgb(0, 0, 0)");
    await expect(
      page.getByRole("img", { name: /Cupertino forecast/ }),
    ).toHaveCount(1);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  });
  test(`tries a sample collection, switches roles and unzips at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await visitIntroduction(page);
    const home = panel(page, "Introduction");
    const scenes = home.locator("section");
    await expect(scenes).toHaveCount(7);
    for (const i of [3, 4, 5, 6]) {
      await scenes.nth(i).evaluate((el) => el.scrollIntoView());
      await expect(scenes.nth(i).getByRole("heading")).toBeInViewport({
        ratio: 1,
      });
      await expect(pull(page)).toBeInViewport({ ratio: 1 });
      if (i === 3) {
        const folder = home.getByRole("group", { name: "Sample collection" });
        await expect(folder).toContainText("2 screens");
        await home.getByRole("button", { name: "Try saving a screen" }).click();
        await expect(folder).toContainText("3 screens");
        await folder.getByRole("button").click();
        await folder.getByRole("textbox").fill("Outdoors / ideas");
        await page.keyboard.press("Enter");
        await expect(folder).toContainText("Outdoors / ideas");
        await home.getByRole("button", { name: "Undo sample save" }).click();
        await expect(folder).toContainText("2 screens");
        await pull(page).click();
        await settled(page, true);
        await libraryLogo(page).click();
        await settled(page, false);
        await expect(folder).toBeInViewport();
      } else if (i === 4) {
        await home.getByRole("button", { name: "Developers" }).click();
        await expect(home.getByText(/See how rings/)).toBeInViewport();
        await home.getByRole("button", { name: "Founders" }).click();
        await expect(home.getByText(/familiar cover/)).toBeInViewport();
      } else if (i === 5) {
        await expect(
          home.getByRole("link", { name: /Submit your app/ }),
        ).toHaveAttribute("href", "/submit");
        await expect(scenes.nth(i).locator("[data-screen]")).toHaveCount(3);
      }
    }
    await home
      .getByRole("button", { name: "Explore the screen library" })
      .click();
    await settled(page, true);
    await expect(page.getByRole("article")).toHaveCount(10);
  });
}

test("reduced motion stacks the three opening frames and supports opting in", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 812 });
  await visitIntroduction(page);
  const home = panel(page, "Introduction");
  const next = home.getByRole("button", { name: "Next design" });
  await expect(next).toBeVisible();
  await expect(next).not.toBeInViewport();
  await home.getByRole("link", { name: "How it works" }).click();
  await expect(home.getByRole("button", { name: "Imagery" })).toBeInViewport();
  await home.getByRole("link", { name: "Compare screens" }).press("Enter");
  await expect(next).toBeInViewport();
  await next.click();
  await expect(
    home.getByRole("img", { name: /Apple Books audiobook/ }),
  ).toBeVisible();
  await home.evaluate((el) => (el.scrollTop = 0));
  await home.getByRole("button", { name: "Enable motion" }).click();
  await expect(next).toBeHidden();
  await home.getByRole("link", { name: "How it works" }).click();
  await expect(home.getByRole("button", { name: "Imagery" })).toBeInViewport();
});

test.describe("phone library", () => {
  test.use({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
    isMobile: true,
  });
  test("opens with a tap and wraps through all six screenshots", async ({
    page,
  }) => {
    await visitIntroduction(page);
    await page
      .getByRole("button", { name: "Explore the library", exact: true })
      .first()
      .tap();
    await settled(page, true);
    const library = panel(page, "Screen library");
    expect(await library.evaluate((el) => el.scrollWidth)).toBe(375);
    await page
      .getByRole("combobox", { name: "Filter screenshots" })
      .selectOption("Education");
    await page
      .getByRole("button", { name: /View all 6 screenshots of Duolingo/ })
      .tap();
    const viewer = page.getByRole("dialog");
    await expect(viewer).toBeVisible();
    await page.getByRole("button", { name: "Previous screenshot" }).tap();
    await expect(viewer).toContainText("6 / 6");
    await page.getByRole("button", { name: "Next screenshot" }).tap();
    await expect(viewer).toContainText("1 / 6");
    await page.getByRole("button", { name: "Close preview" }).tap();
    await expect(viewer).toHaveCount(0);
    await libraryLogo(page).tap();
    await settled(page, false);
    await pull(page).tap();
    await settled(page, true);
    await expect(page.getByRole("article")).toHaveCount(1);
  });

  test("keeps touch swipes on the carousel independent of the zipper", async ({
    page,
  }) => {
    await visitIntroduction(page);
    const cdp = await page.context().newCDPSession(page);
    async function swipe(x: number, end: number, cancel = false) {
      const send = (
        type: "touchStart" | "touchMove" | "touchCancel" | "touchEnd",
        at?: number,
      ) =>
        cdp.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: at ? [{ x: at, y: 406 }] : [],
        });
      await send("touchStart", x);
      for (let i = 1; i <= 8; i++)
        await send("touchMove", x + ((end - x) * i) / 8);
      await send(cancel ? "touchCancel" : "touchEnd");
    }
    const home = panel(page, "Introduction");
    await home.locator("#compare").evaluate((el) => el.scrollIntoView());
    await expect(
      home.getByRole("button", { name: "Next design" }),
    ).toBeInViewport();
    await swipe(265, 105);
    await expect(
      home.getByRole("img", { name: /Apple Books audiobook/ }),
    ).toBeVisible();
    await settled(page, false);
    await swipe(30, 315, true);
    await settled(page, false);
    await swipe(30, 315);
    await settled(page, true);
    await libraryLogo(page).tap();
    await settled(page, false);
    await expect(
      home.getByRole("img", { name: /Apple Books audiobook/ }),
    ).toBeInViewport();
  });
});

test("keeps both footer animations accessible at either motion preference", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await visitIntroduction(page);
  for (const dark of [true, false]) {
    const active = panel(page, dark ? "Introduction" : "Screen library");
    await active.evaluate((el) => (el.scrollTop = el.scrollHeight));
    const art = active.locator('img[src*="screely-autumn-footer"]');
    await expect(art).toHaveAttribute(
      "src",
      `/assets/screely-autumn-footer-bg${dark ? "-dark" : ""}.gif`,
    );
    for (const reducedMotion of ["reduce", "no-preference"] as const) {
      await page.emulateMedia({ reducedMotion });
      await expect(art).toBeInViewport();
      await expect
        .poll(() => art.evaluate((el) => (el as HTMLImageElement).naturalWidth))
        .toBeGreaterThan(0);
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    if (dark) await pull(page).press("Enter");
    else {
      await expect(libraryLogo(page)).toBeInViewport();
      await libraryLogo(page).press("Enter");
    }
    await settled(page, dark);
  }
});
