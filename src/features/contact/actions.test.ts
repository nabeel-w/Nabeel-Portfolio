import { beforeEach, describe, expect, it, vi } from "vitest";

const { getDb, allow, recordEvent, mailEnquiry } = vi.hoisted(() => ({
  ...{ getDb: vi.fn(), allow: vi.fn() },
  ...{ recordEvent: vi.fn(), mailEnquiry: vi.fn() },
}));
vi.mock("next/server", () => ({ after: (work: () => void) => work() }));
vi.mock("@/features/mail/enquiry", () => ({ mailEnquiry }));
vi.mock("@/lib/db", () => ({ getDb }));
vi.mock("@/lib/rate-limit", () => ({ allow }));
vi.mock("@/features/analytics/record", () => ({ recordEvent }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

import { sendMessage } from "./actions";

const send = (fields: Record<string, string>) => {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  return sendMessage(null, form);
};
const good = { name: "Ada", email: "ada@example.com", message: "Hello, I read your post." };

describe("sendMessage", () => {
  const create = vi.fn();
  const findFirst = vi.fn();
  beforeEach(() => {
    create.mockReset();
    findFirst.mockReset().mockResolvedValue(null);
    mailEnquiry.mockReset();
    recordEvent.mockReset();
    allow.mockReset().mockResolvedValue(true);
    getDb.mockReturnValue({ contactSubmission: { create, findFirst } });
  });

  it("saves only the three fields people can see", async () => {
    expect((await send({ ...good, read: "true", id: "x" }))?.ok).toBe(true);
    expect(create).toHaveBeenCalledWith({ data: { ...good, source: null } });
    expect(mailEnquiry).toHaveBeenCalledWith(expect.anything(), good, "en");
  });

  it("marks what is missing and keeps what was typed", async () => {
    const state = await send({ ...good, email: "nope", message: "short" });
    expect(Object.keys(state?.errors ?? {})).toEqual(["email", "message"]);
    expect(state?.values).toMatchObject({ name: "Ada", message: "short" });
    expect(create).not.toHaveBeenCalled();
  });

  it("saves likely spam with the reason, but sends no email", async () => {
    findFirst.mockResolvedValue({ id: "other" });
    expect((await send({ ...good, seconds: "42.0" }))?.ok).toBe(true);
    expect(create.mock.calls[0][0].data.source).toBe("spam: the same text came from someone else");
    expect(mailEnquiry).not.toHaveBeenCalled();
    expect(recordEvent).toHaveBeenCalledTimes(0);
  });

  it("quietly drops bots, and stops floods", async () => {
    expect((await send({ ...good, website: "http://spam.test" }))?.ok).toBe(true);
    allow.mockResolvedValue(false);
    expect((await send(good))?.ok).toBe(false);
    expect(create).not.toHaveBeenCalled();
    expect(mailEnquiry).not.toHaveBeenCalled();
  });

  it("never claims success when saving failed", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    create.mockRejectedValue(new Error("down"));
    expect(await send(good)).toMatchObject({ ok: false, values: good });
    getDb.mockReturnValue(null);
    expect((await send(good))?.ok).toBe(false);
  });
});
