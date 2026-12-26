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

test("the intro plays once, over a page that already works", async ({ page }) => {
  await page.goto("/", { waitUntil: "commit" });
  await expect(page.locator("#splash")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // Clicks go straight through it
  expect(await page.locator("#splash").evaluate((strip) => getComputedStyle(strip).pointerEvents)).toBe("none");
  await expect(page.locator("#splash")).toBeHidden({ timeout: 2500 });
  await page.reload();
  await expect(page.locator("#splash")).toBeHidden();
  await page.getByRole("link", { name: "See the work" }).click();
  await expect(page).toHaveURL(/#work$/);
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

test("the menu fits beside the logo, even on the narrowest phones", async ({ page }) => {
  await skipSplash(page);
  for (const width of [320, 360, 375, 412])
    for (const path of ["/", "/de"]) {
      await page.setViewportSize({ width, height: 700 });
      await page.goto(path);
      const logo = (await page.locator("header a").first().boundingBox())!;
      const menu = (await page.locator("header nav ul").boundingBox())!;
      expect(menu.height, `${path} at ${width}`).toBeLessThan(50);
      expect(menu.x, `${path} at ${width}`).toBeGreaterThanOrEqual(logo.x + logo.width);
      expect(menu.x + menu.width, `${path} at ${width}`).toBeLessThanOrEqual(width - 19);
    }
});

test("nothing is cut off or scrolls sideways on small phones and tablets", async ({ page }) => {
  await skipSplash(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 360, 375, 800])
    for (const path of ["/", "/de", "/about", "/de/about", "/blog", "/work/anonify", "/de/work/anonify", "/de/privacy"]) {
      await page.setViewportSize({ width, height: 700 });
      await page.goto(path);
      const cut = await page.evaluate(() =>
        [...document.querySelectorAll("h1, h2, h3, p, li, dd, a, button, input, textarea, img")]
          // Code, tables and diagrams scroll inside their own box
          .filter((element) => !element.closest("pre, table, [data-sheet], .sr-only, [aria-hidden=true], dialog"))
          .filter((element) => element.getBoundingClientRect().right > document.documentElement.clientWidth + 1)
          .map((element) => `${element.tagName} ${element.textContent?.slice(0, 40)}`),
      );
      expect(cut, `${path} at ${width}`).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${path} at ${width}`).toBeLessThanOrEqual(width);
    }
});

test("tablets get the form and the two stages at full width", async ({ page }) => {
  await skipSplash(page);
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto("/");
  const [form, guitar] = [page.locator("#contact form"), page.locator("#contact img")];
  expect((await guitar.boundingBox())!.y).toBeGreaterThan((await form.boundingBox())!.y + (await form.boundingBox())!.height);
  const starts = await page
    .locator("#journey ol > li > span:nth-child(2)")
    .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().x));
  expect(new Set(starts).size, "the companies start at different places").toBe(1);
});

test("a click anywhere on a project card opens it, except on the link to the code", async ({ page }) => {
  await skipSplash(page);
  await page.goto("/");
  const card = page.locator("#work li").filter({ hasText: "CodeSpace" });
  await expect(card.getByRole("link", { name: /^GitHub ?: CodeSpace$/ })).toHaveAttribute("href", /github\.com/);
  const code = card.getByRole("link", { name: /^GitHub ?: CodeSpace$/ });
  await code.scrollIntoViewIfNeeded();
  expect(
    await code.evaluate((link) => {
      const { x, y, width, height } = link.getBoundingClientRect();
      return document.elementFromPoint(x + width / 2, y + height / 2) === link;
    }),
  ).toBe(true);
  const picture = card.locator("img");
  await picture.scrollIntoViewIfNeeded();
  const box = (await picture.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page).toHaveURL(/\/work\/code-space$/);
  await expect(page.getByRole("navigation", { name: "All work" }).getByRole("link")).toHaveCount(2);
});

test("the header comes back when scrolling up, and marks the page", async ({ page }) => {
  await skipSplash(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/work/anonify");
  const menu = page.getByRole("navigation", { name: "Main" });
  await expect(menu.locator("[aria-current]")).toHaveText("Work");
  await expect(menu).toBeInViewport();
  const scrollTo = (top: number) => page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), top);
  await scrollTo(1500);
  await expect(menu).not.toBeInViewport();
  await scrollTo(1300);
  await expect(menu).toBeInViewport();
  await scrollTo(1400);
  await expect(menu).not.toBeInViewport();
  await scrollTo(0);
  await expect(page.locator(".header-bar")).not.toHaveAttribute("data-bar");
  await expect(menu).toBeInViewport();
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

/** Compressed kilobytes a first visit may cost. Raise a number only on purpose: it is what keeps the site fast. */
const budgets = [
  { path: "/", script: 360, total: 950 },
  { path: "/blog/journey-of-a-file-through-anonify", script: 230, total: 550 },
];
for (const budget of budgets)
  test(`${budget.path} stays small and steady`, async ({ page }) => {
    await skipSplash(page);
    const sizes: Promise<{ script: boolean; bytes: number }>[] = [];
    page.on("requestfinished", (request) =>
      sizes.push(
        request.sizes().then(
          ({ responseBodySize }) => ({ script: request.resourceType() === "script", bytes: responseBodySize }),
          () => ({ script: false, bytes: 0 }),
        ),
      ),
    );
    await page.goto(budget.path);
    await page.waitForLoadState("networkidle");
    const files = await Promise.all(sizes);
    const kilobytes = (list: { bytes: number }[]) => Math.round(list.reduce((sum, file) => sum + file.bytes, 0) / 1024);
    const [script, total] = [kilobytes(files.filter((file) => file.script)), kilobytes(files)];
    test.info().annotations.push({ type: "size", description: `${script} KB of script, ${total} KB in all` });
    expect(script, "KB of script").toBeLessThan(budget.script);
    expect(total, "KB in all").toBeLessThan(budget.total);
    const shift = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let sum = 0;
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries() as (PerformanceEntry & { value: number })[]) sum += entry.value;
          }).observe({ type: "layout-shift", buffered: true });
          setTimeout(() => resolve(sum), 300);
        }),
    );
    expect(shift, "things jump while loading").toBeLessThan(0.05);
  });

test("the whole home page works with the keyboard, and shows where you are", async ({ page }) => {
  await skipSplash(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const seen: string[] = [];
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press("Tab");
    const stop = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null;
      if (!element || element === document.body) return null;
      const { outlineStyle, boxShadow } = getComputedStyle(element);
      const box = element.getBoundingClientRect();
      return {
        name: element.getAttribute("aria-label") || element.textContent?.trim() || element.getAttribute("name") || element.tagName,
        marked: outlineStyle !== "none" || boxShadow !== "none",
        visible: box.width > 0 && box.bottom > 0 && box.top < innerHeight && box.right > 0,
      };
    });
    if (!stop) break;
    expect(stop, stop.name).toMatchObject({ marked: true, visible: true });
    seen.push(stop.name);
    if (stop.name === "Terminal") break;
  }
  expect(seen[0]).toBe("Skip to content");
  expect(seen).toEqual(expect.arrayContaining(["Blog", "See the work", "Send it", "Terminal"]));
});

test("nothing flashes faster than three times a second", async ({ page }) => {
  for (const path of ["/", "/nope"]) {
    await page.goto(path);
    const fast = await page.evaluate(() =>
      document
        .getAnimations()
        .filter((animation) => {
          const effect = animation.effect as KeyframeEffect;
          const { iterations, duration } = effect.getTiming();
          const flashes = effect
            .getKeyframes()
            .some((frame) => ["opacity", "backgroundColor", "color", "filter"].some((key) => key in frame));
          return flashes && iterations === Infinity && Number(duration) < 334;
        })
        .map((animation) => (animation as CSSAnimation).animationName),
    );
    expect(fast, path).toEqual([]);
  }
});

test("the health check answers and gives nothing away", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(Object.keys(await response.json()).sort()).toEqual(["backup", "database", "ok"]);
});

test("the blog can be searched and narrowed to a topic", async ({ page }) => {
  await skipSplash(page);
  await page.goto("/blog");
  const titles = page.getByRole("main").getByRole("heading", { level: 2 });
  await expect(titles).toHaveCount(3);
  await page.getByRole("searchbox", { name: "Search" }).fill("sunday deployment");
  await expect(titles).toHaveText(["A Sunday morning, a deployment warning"]);
  await page.getByRole("searchbox", { name: "Search" }).fill("zebra");
  await expect(page.getByText("Nothing here matches that.")).toBeVisible();

  // With the built-in content every post has topics. The live content may have none
  await page.goto("/blog/journey-of-a-file-through-anonify");
  await expect(page.getByRole("navigation", { name: "Rebuilding Anonify" }).getByRole("listitem")).toHaveCount(3);
  const topic = page.getByRole("list", { name: "Topics" }).getByRole("link").first();
  if (!(await topic.count())) return;
  const name = (await topic.textContent())!;
  await topic.click();
  await expect(page.getByRole("button", { name, exact: true })).toHaveAttribute("aria-pressed", "true");
  expect(await titles.count()).toBeGreaterThan(0);
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(titles).toHaveCount(3);
  await page.goBack();
  await expect(page.getByRole("button", { name, exact: true })).toHaveAttribute("aria-pressed", "true");
});
