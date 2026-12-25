import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/** These never write anything, so they are safe to run against a configured database. */
const pages = ["/", "/about", "/blog", "/blog/journey-of-a-file-through-anonify", "/work/anonify", "/privacy", "/login"];

const skipSplash = (page: Page) => page.addInitScript(() => sessionStorage.setItem("splash", "1"));

for (const path of pages) {
  test(`${path} works and is accessible`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await skipSplash(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page).toHaveTitle(/Nabeel Wasif|Sign in/);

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
  for (const path of ["/robots.txt", "/sitemap.xml", "/llms.txt", "/llms-full.txt", "/feed.xml", "/og/home", "/manifest.webmanifest"])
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
