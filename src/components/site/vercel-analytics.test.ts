import { afterEach, describe, expect, it, vi } from "vitest";
import { unlessAskedNotTo } from "./vercel-analytics";

const view = { type: "pageview" as const, url: "https://example.com/blog" };

afterEach(() => vi.unstubAllGlobals());

describe("unlessAskedNotTo", () => {
  it.each([
    ["no signal", {}, view],
    ["Do Not Track switched off", { doNotTrack: "0" }, view],
    ["Do Not Track", { doNotTrack: "1" }, null],
    ["Global Privacy Control", { globalPrivacyControl: true }, null],
  ])("%s", (_, signals, expected) => {
    vi.stubGlobal("navigator", signals);
    expect(unlessAskedNotTo(view)).toEqual(expected);
  });
});
