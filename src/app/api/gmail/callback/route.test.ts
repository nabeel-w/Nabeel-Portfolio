import { beforeEach, expect, it, vi } from "vitest";

const { requireAdmin, connect, jar } = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  connect: vi.fn(async () => {}),
  jar: { get: vi.fn(), delete: vi.fn() },
}));
vi.mock("@/lib/session", () => ({ requireAdmin }));
vi.mock("@/features/mail/gmail", () => ({ connect, gmailReady: () => true }));
vi.mock("next/headers", () => ({ cookies: async () => jar }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(to);
  },
}));

import { GET } from "./route";

const back = (query: string) => GET(new Request(`https://site.test/api/gmail/callback?${query}`));

beforeEach(() => {
  connect.mockClear();
  requireAdmin.mockReset().mockResolvedValue({ db: {}, user: { id: "u1" } });
  jar.get.mockReturnValue({ value: "mine" });
});

it("connects only what this signed-in browser asked for", async () => {
  await expect(back("code=c&state=mine")).rejects.toThrow("mail=connected");
  expect(connect).toHaveBeenCalledWith({}, "u1", "c");
  connect.mockClear();
  await expect(back("code=c&state=theirs")).rejects.toThrow("mail=refused");
  await expect(back("error=access_denied&state=mine")).rejects.toThrow("mail=refused");
  jar.get.mockReturnValue(undefined);
  await expect(back("code=c")).rejects.toThrow("mail=refused");
  requireAdmin.mockRejectedValue(new Error("redirect /login"));
  await expect(back("code=c&state=mine")).rejects.toThrow("/login");
  expect(connect).not.toHaveBeenCalled();
});
