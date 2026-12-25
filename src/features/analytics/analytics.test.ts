import { beforeEach, describe, expect, it, vi } from "vitest";

const { getDb } = vi.hoisted(() => ({ getDb: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb }));

import { GET as cron } from "@/app/api/cron/daily/route";
import { POST } from "@/app/api/event/route";
import { visitorHash } from "@/lib/visitor";
import { classify, deviceOf, isBot } from "./classify";
import { recordEvent } from "./record";
import { fillDays } from "./report";

const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1";

describe("classify", () => {
  it.each([
    ["https://www.google.co.in/search?q=secret", "SEARCH", "google.co.in"],
    ["https://gemini.google.com/app", "AI", "gemini.google.com"],
    ["https://chatgpt.com/c/123", "AI", "chatgpt.com"],
    ["https://mail.google.com/", "EMAIL", "mail.google.com"],
    ["https://lnkd.in/abc", "SOCIAL", "lnkd.in"],
    ["https://x.com/a", "SOCIAL", "x.com"],
    ["https://netflix.com/", "REFERRAL", "netflix.com"],
    ["https://notgoogle.example/", "REFERRAL", "notgoogle.example"],
    ["https://my.site/blog", "DIRECT", null],
    ["", "DIRECT", null],
    ["nonsense", "DIRECT", null],
  ])("%s is %s", (referrer, source, host) => expect(classify(referrer, "my.site")).toEqual({ source, referrer: host }));
});

it("knows bots and devices", () => {
  expect(isBot("Googlebot/2.1")).toBe(true);
  expect(isBot(null)).toBe(true);
  expect(isBot(iphone)).toBe(false);
  expect(deviceOf(iphone)).toBe("Phone");
});

describe("visitorHash", () => {
  const visitor = (ip: string) => new Headers({ "x-real-ip": ip, "user-agent": iphone });
  it("is the same all day, new the next day, and never contains the address", () => {
    vi.stubEnv("ANALYTICS_SALT", "salt");
    const morning = visitorHash(visitor("1.2.3.4"), new Date("2026-12-26T01:00:00Z"));
    expect(visitorHash(visitor("1.2.3.4"), new Date("2026-12-26T23:00:00Z"))).toBe(morning);
    expect(visitorHash(visitor("1.2.3.4"), new Date("2026-12-27T01:00:00Z"))).not.toBe(morning);
    expect(visitorHash(visitor("1.2.3.5"), new Date("2026-12-26T01:00:00Z"))).not.toBe(morning);
    expect(morning).toMatch(/^[0-9a-f]{32}$/);
  });
  it("counts nobody when there is no salt", () => {
    vi.stubEnv("ANALYTICS_SALT", "");
    expect(visitorHash(visitor("1.2.3.4"), new Date())).toBeNull();
  });
});

describe("POST /api/event", () => {
  const event = { count: vi.fn(), create: vi.fn() };
  const send = (body: unknown, headers: Record<string, string> = {}) =>
    POST(
      new Request("https://my.site/api/event", {
        method: "POST",
        headers: { "sec-fetch-site": "same-origin", "user-agent": iphone, "x-real-ip": "1.2.3.4", host: "my.site", ...headers },
        body: JSON.stringify(body),
      }),
    );
  const view = { type: "PAGEVIEW", path: "/blog", referrer: "https://www.linkedin.com/feed/?private=1" };

  beforeEach(() => {
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("ANALYTICS_SALT", "salt");
    event.count.mockReset().mockResolvedValue(0);
    event.create.mockReset();
    getDb.mockReturnValue({ analyticsEvent: event });
  });

  it("saves a view without the address or the full referrer", async () => {
    expect((await send(view)).status).toBe(204);
    const saved = JSON.stringify(event.create.mock.calls[0][0]);
    expect(saved).toContain('"referrer":"linkedin.com"');
    expect(saved).not.toMatch(/1\.2\.3\.4|private/);
  });

  it.each([
    ["Do Not Track", { dnt: "1" }],
    ["Global Privacy Control", { "sec-gpc": "1" }],
    ["another website", { "sec-fetch-site": "cross-site" }],
    ["the signed-in owner", { cookie: "better-auth.session_token=abc.def" }],
    ["a bot", { "user-agent": "GPTBot/1.0" }],
  ])("does not count %s", async (_name, headers) => {
    expect((await send(view, headers as unknown as Record<string, string>)).status).toBe(204);
    expect(event.create).not.toHaveBeenCalled();
  });

  it("does not count a contact message from someone who opted out", async () => {
    const headers = new Headers({ "user-agent": iphone, "x-real-ip": "1.2.3.4", "sec-gpc": "1" });
    expect(await recordEvent(getDb(), headers, { type: "CONTACT_SUBMIT", path: "/" })).toBe(false);
    expect(event.create).not.toHaveBeenCalled();
  });

  it("ignores bad input, floods and previews", async () => {
    await send({ type: "PAGEVIEW", path: "/<script>" });
    await send({ type: "CONTACT_SUBMIT", path: "/" });
    event.count.mockResolvedValue(400);
    await send(view);
    event.count.mockResolvedValue(0);
    vi.stubEnv("VERCEL_ENV", "preview");
    await send(view);
    expect(event.create).not.toHaveBeenCalled();
  });
});

describe("nightly job", () => {
  it("needs the secret", async () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    const call = (authorization?: string) =>
      cron(new Request("https://my.site/api/cron/daily", { headers: authorization ? { authorization } : {} }));
    getDb.mockReturnValue(null);
    expect((await call()).status).toBe(401);
    expect((await call("Bearer wrong")).status).toBe(401);
    expect((await call("Bearer s3cret")).status).toBe(200);
    vi.stubEnv("CRON_SECRET", "");
    expect((await call("Bearer ")).status).toBe(401);
  });
});

it("shows quiet days as zero", () => {
  const days = fillDays([{ day: "2026-12-31", views: 5, visitors: 2 }], "2026-12-30", 3);
  expect(days.map((d) => [d.day, d.views])).toEqual([
    ["2026-12-30", 0],
    ["2026-12-31", 5],
    ["2027-01-01", 0],
  ]);
});
