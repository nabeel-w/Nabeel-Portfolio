import { describe, expect, it, vi } from "vitest";
import { localPath } from "@/i18n/locale";
import { longDate, longDateTime, period } from "./dates";
import { readingMinutes } from "./reading";
import { siteUrl } from "./site-url";

describe("period", () => {
  const sep = new Date("2025-09-01");
  it("covers finished, current, single-month and unannounced", () => {
    expect(period(new Date("2025-02-01"), new Date("2025-08-01"))).toBe("Feb 2025 to Aug 2025");
    expect(period(sep, null)).toMatch(/^Sept? 2025 to now$/);
    expect(period(sep, sep)).toMatch(/^Sept? 2025$/);
    expect(period(null, null)).toBeNull();
  });
});

it("writes dates and periods in German", () => {
  expect(longDate("2026-09-29T02:05:38Z", "de")).toBe("29. September 2026");
  expect(period(new Date("2025-09-01"), null, "de")).toBe("Sept. 2025 bis heute");
});

it("puts German addresses under /de", () => {
  expect(["/", "/blog", "/#contact"].map((path) => localPath("de", path))).toEqual(["/de", "/de/blog", "/de#contact"]);
  expect(localPath("en", "/#contact")).toBe("/#contact");
});

it("dates posts by the author's clock, not the server's", () => {
  expect(longDate("2026-12-25T22:05:00Z")).toBe("26 December 2026");
  expect(longDateTime("2026-12-25T22:05:00Z")).toBe("26 December 2026, 03:35");
});

describe("readingMinutes", () => {
  it("never returns less than a minute", () => expect(readingMinutes("")).toBe(1));
  it("skips the code of diagrams", () => expect(readingMinutes("```mermaid\n" + "A --> B\n".repeat(900) + "```\n\nHi")).toBe(1));
  it("counts words but not link targets", () => {
    const link = "[word](https://example.com/a/very/long/path/that/is/not/read)";
    expect(readingMinutes(Array(440).fill(link).join(" "))).toBe(2);
  });
});

describe("siteUrl", () => {
  it("removes a trailing slash from the configured origin", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.com/");
    expect(siteUrl("/blog")).toBe("https://example.com/blog");
  });
  it("uses Vercel's production host when nothing is configured", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "nabeel.example.com");
    expect(siteUrl()).toBe("https://nabeel.example.com");
  });
});
