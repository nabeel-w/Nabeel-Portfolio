import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/** These never write anything, so they are safe to run against a configured database. */
const pages = ["/", "/about", "/blog", "/blog/journey-of-a-file-through-anonify", "/work/anonify", "/privacy", "/login"];
const german = ["/de", "/de/about", "/de/blog", "/de/blog/journey-of-a-file-through-anonify", "/de/work/anonify", "/de/privacy"];

const skipSplash = (page: Page) => page.addInitScript(() => sessionStorage.setItem("splash", "1"));

for (const path of [...pages, ...german]) {
  test(`${path} works and is accessible`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await skipSplash(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page).toHaveTitle(/Nabeel Wasif|Sign in/);
    await expect(page.locator("html")).toHaveAttribute("lang", path.startsWith("/de") ? "de" : "en");

    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sideways, "the page scrolls sideways").toBeLessThanOrEqual(0);

    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("the splash plays once, then the page is usable", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#splash")).toBeVisible();
  await expect(page.locator("#splash")).toBeHidden({ timeout: 6000 });
  await page.reload();
  await expect(page.locator("#splash")).toBeHidden();
  await page.getByRole("link", { name: "See the work" }).click();
  await expect(page).toHaveURL(/#work$/);
});

test("any key skips the splash", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#splash")).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.locator("#splash")).toHaveAttribute("data-leaving", "");
});

test("no splash for reduced motion or a link to a section", async ({ page, context }) => {
  await page.goto("/#contact");
  await expect(page.locator("#splash")).toBeHidden();
  const calm = await context.newPage();
  await calm.emulateMedia({ reducedMotion: "reduce" });
  await calm.goto("/");
  await expect(calm.locator("#splash")).toBeHidden();
});

test("the page is complete without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator("#splash")).toBeHidden();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Anonify 2.0" })).toBeVisible();
  await context.close();
});

test("the contact form explains what is missing", async ({ page }) => {
  await skipSplash(page);
  await page.goto("/#contact");
  await page.getByRole("button", { name: "Send it" }).click();
  await expect(page.getByText("Tell me your name")).toBeVisible();
  await expect(page.getByLabel("Name")).toBeFocused();
});

test("the skip link is the first stop for the keyboard", async ({ page }) => {
  await skipSplash(page);
  await page.goto("/blog");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
});

test("strangers can't reach the admin", async ({ page, request }) => {
  await page.goto("/admin/posts");
  await expect(page).toHaveURL(/\/login\?next=/);
  const forged = await request.get("/admin/visitors/export", {
    headers: { cookie: "better-auth.session_token=forged.value" },
    maxRedirects: 0,
  });
  expect(await forged.text()).not.toContain("day,page,views");
});

test("search engines get their files", async ({ request }) => {
  for (const path of [
    "/robots.txt",
    "/sitemap.xml",
    "/llms.txt",
    "/llms-full.txt",
    "/feed.xml",
    "/og/home",
    "/og/de/home",
    "/de/feed.xml",
    "/manifest.webmanifest",
  ])
    expect((await request.get(path)).status(), path).toBe(200);
});

test("the hidden terminal opens, answers and goes places", async ({ page }) => {
  await skipSplash(page);
  await page.goto("/blog");
  await page.getByRole("button", { name: "Terminal" }).click();
  const terminal = page.getByRole("dialog", { name: "Terminal" });
  await terminal.getByRole("textbox").fill("cat secrets.txt");
  await page.keyboard.press("Enter");
  await expect(terminal).toContainText("Redacted by Anonify");
  await terminal.getByRole("textbox").fill("cd about");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/about$/);
  await expect(terminal).toBeHidden();
});

test("sound is off until someone turns it on, and stays as chosen", async ({ page }) => {
  await skipSplash(page);
  await page.goto("/about");
  const toggle = page.getByRole("button", { name: "Sound" });
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
});

test("the language switch keeps the page, and German pages stay German", async ({ page }) => {
  await skipSplash(page);
  await page.goto("/blog/bringing-anonify-back");
  await page.getByRole("link", { name: "Auf Deutsch lesen" }).click();
  await expect(page).toHaveURL(/\/de\/blog\/bringing-anonify-back$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ein Sonntagmorgen und eine Warnung");
  await expect(page.getByText("Mein Deutsch lädt noch")).toBeVisible();
  const internal = await page.locator("a[href^='/']").evaluateAll((links) => links.map((a) => a.getAttribute("href")!));
  expect(internal.filter((href) => !/^\/(de|media)\b/.test(href))).toEqual(["/blog/bringing-anonify-back"]);
  await page.getByRole("link", { name: "Read in English" }).click();
  await expect(page).toHaveURL(/\d\/blog\/bringing-anonify-back$/);
});

test("both languages name each other for search engines", async ({ page }) => {
  for (const path of ["/about", "/de/about"]) {
    await page.goto(path);
    await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", new RegExp(`${path}$`));
    await expect(page.locator("link[hreflang=en]")).toHaveAttribute("href", /(?<!\/de)\/about$/);
    await expect(page.locator("link[hreflang=de]")).toHaveAttribute("href", /\/de\/about$/);
  }
});

test("the German contact form answers in German", async ({ page }) => {
  await skipSplash(page);
  await page.goto("/de#contact");
  await page.getByRole("button", { name: "Abschicken" }).click();
  await expect(page.getByText("Verrate mir deinen Namen")).toBeVisible();
});

test("unknown addresses get a page in the right language that search engines skip", async ({ page }) => {
  for (const [path, title] of [
    ["/nope", "This page was redacted"],
    ["/blog/nope", "This page was redacted"],
    ["/de/nope", "Diese Seite wurde geschwärzt"],
    ["/de/blog/nope", "Diese Seite wurde geschwärzt"],
  ]) {
    const response = await page.goto(path);
    // The first request for an unknown post is streamed, so its status is sent before the post is looked up
    if (!path.includes("/blog/")) expect(response?.status(), path).toBe(404);
    await expect(page.locator("meta[name=robots][content*=noindex]").first()).toBeAttached();
    await expect(page.locator("meta[name=robots][content^=index]")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page.locator(".sprite-lost")).toBeVisible();
  }
  for (const strip of ["lost", "knockout"]) expect((await page.request.get(`/art/${strip}.webp`)).status()).toBe(200);
});

test("the menu fits on one line, even on the narrowest phones", async ({ page }) => {
  await skipSplash(page);
  for (const width of [320, 360, 412])
    for (const path of ["/", "/de"]) {
      await page.setViewportSize({ width, height: 700 });
      await page.goto(path);
      expect((await page.locator("header").first().boundingBox())!.height, `${path} at ${width}`).toBeLessThan(85);
    }
});

test("diagrams are drawn on the server, fit the screen and can be read as text", async ({ browser, page }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const plain = await context.newPage();
  await plain.goto("/de/work/anonify");
  await expect(plain.locator(".diagram svg:visible")).toHaveCount(1);
  await context.close();

  await skipSplash(page);
  await page.goto("/de/work/anonify");
  const drawing = page.getByRole("img", { name: "Der Weg einer Datei durch Anonify" });
  await expect(drawing).toBeVisible();
  const letters = await drawing
    .locator("text")
    .first()
    .evaluate((text) => text.getBoundingClientRect().height);
  expect(letters, "the letters are too small to read").toBeGreaterThan(12);
  await page.getByText("Diagramm als Text lesen").click();
  await expect(page.locator(".diagram pre")).toContainText("flowchart LR");
});
