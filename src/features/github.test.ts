import { afterEach, expect, it, vi } from "vitest";
import { latestRelease } from "./github";

afterEach(() => vi.unstubAllGlobals());
const answer = (status: number, body: unknown = {}) => {
  const fetch = vi.fn().mockResolvedValue(Response.json(body, { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
};

it("reads the newest release", async () => {
  const fetch = answer(200, {
    tag_name: "v1.2",
    published_at: "2026-12-17T19:41:25Z",
    html_url: "https://github.com/a/b/releases/tag/v1.2",
  });
  expect(await latestRelease("https://github.com/a/b/")).toMatchObject({ version: "v1.2", publishedAt: "2026-12-17T19:41:25Z" });
  expect(fetch.mock.calls[0][0]).toBe("https://api.github.com/repos/a/b/releases/latest");
});

it("does without when there is none, GitHub is busy or the link goes elsewhere", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  answer(404);
  expect(await latestRelease("https://github.com/a/b")).toBeNull();
  answer(403);
  expect(await latestRelease("https://github.com/a/b")).toBeNull();
  answer(200, { tag_name: 5 });
  expect(await latestRelease("https://github.com/a/b")).toBeNull();
  const fetch = answer(200);
  expect(await latestRelease("https://gitlab.com/a/b")).toBeNull();
  expect(await latestRelease("https://github.com/a")).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
});
