import { beforeEach, describe, expect, it, vi } from "vitest";

const { allow, countError } = vi.hoisted(() => ({ allow: vi.fn(), countError: vi.fn(async () => {}) }));
vi.mock("@/lib/rate-limit", () => ({ allow }));
vi.mock("@/features/health/errors", () => ({ countError }));
vi.mock("@/features/content/queries", () => ({ getSite: async () => ({ name: "Nabeel Wasif" }) }));
vi.mock("@/lib/env", () => ({
  env: { GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret", BETTER_AUTH_SECRET: "a-test-secret-of-enough-letters-000" },
}));

import type { PrismaClient } from "@/generated/prisma/client";
import { mailEnquiry } from "./enquiry";
import { connect, consentUrl, lock, unlock } from "./gmail";
import { alertLetter, thanksLetter } from "./letters";
import { encodeMail, headerText } from "./message";

const from = { name: "Nabeel Wasif", email: "owner@example.com" };
const read = (raw: string) => Buffer.from(raw, "base64url").toString();
const enquiry = { name: "Ada", email: "ada@example.com", message: "Hello, I read your post." };

describe("letters", () => {
  it("can't be made to carry someone else's advert", () => {
    for (const name of ["Win at evil.com", "https://evil.test", "<b>Ada</b>", "A".repeat(60), "Ada\nBcc: x@y.z"]) {
      const { subject, text, html } = thanksLetter({ ...enquiry, name }, "en", "Nabeel Wasif");
      expect(subject + text + html).not.toContain(name.slice(0, 41));
      expect(text).toMatch(/^Got it\.\n/);
    }
    expect(thanksLetter({ ...enquiry, name: "Jörg-Peter O'Neil" }, "de", "N").text).toMatch(/^Angekommen, Jörg-Peter O'Neil\./);
  });

  it("tells the owner everything and answers go to the sender", () => {
    const mail = read(encodeMail(alertLetter(from.email, { ...enquiry, name: "Zoë\r\nBcc: spy@example.com" }), from));
    const [head, body] = mail.split("\r\n\r\n");
    expect(head).toContain("Reply-To: <ada@example.com>");
    expect(head).not.toMatch(/^Bcc/im);
    expect(Buffer.from(body, "base64").toString()).toContain(enquiry.message);
  });

  it("writes headers that survive any language, and refuses unsafe addresses", () => {
    expect(headerText("I got your message")).toBe("I got your message");
    const long = "Nachricht für Übergröße हिन्दी اردو 👋".repeat(3);
    const words = headerText(long).split("\r\n ");
    expect(words.every((word) => word.length <= 75)).toBe(true);
    expect(words.map((word) => Buffer.from(word.slice(10, -2), "base64").toString()).join("")).toBe(long);
    expect(() => encodeMail({ to: "a@b.c>, <d@e.f", subject: "", text: "" }, from)).toThrow();
  });
});

describe("Gmail", () => {
  const account = { findUnique: vi.fn(), upsert: vi.fn() };
  const db = { account } as unknown as PrismaClient;
  const fetched = vi.fn();
  const answer = (body: object, status = 200) => new Response(JSON.stringify(body), { status });
  const sent = () =>
    fetched.mock.calls.filter(([url]) => String(url).includes("/messages/send")).map(([, init]) => read(JSON.parse(init.body).raw));

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", fetched);
    fetched.mockReset().mockImplementation(async (url) => answer(String(url).includes("token") ? { access_token: "t" } : { id: "1" }));
    account.findUnique.mockReset().mockResolvedValue({ accountId: from.email, refreshToken: lock("lasting") });
    account.upsert.mockReset();
    allow.mockReset().mockResolvedValue(true);
    countError.mockClear();
  });

  it("asks only for sending, and keeps the token locked", async () => {
    expect(new URL(consentUrl("s")).searchParams.get("scope")).toBe("openid email https://www.googleapis.com/auth/gmail.send");
    const id_token = `x.${Buffer.from(JSON.stringify({ email: from.email })).toString("base64url")}.x`;
    const scope = "openid https://www.googleapis.com/auth/gmail.send";
    fetched.mockResolvedValue(answer({ refresh_token: "lasting", scope, id_token }));
    await connect(db, "u1", "code");
    const { create } = account.upsert.mock.calls[0][0];
    expect(create.accountId).toBe(from.email);
    expect(JSON.stringify(create)).not.toContain("lasting");
    expect(unlock(create.refreshToken)).toBe("lasting");
    fetched.mockResolvedValue(answer({ refresh_token: "lasting", scope: "openid", id_token }));
    await expect(connect(db, "u1", "code")).rejects.toThrow("no permission");
  });

  it("writes to the owner and thanks the sender", async () => {
    await mailEnquiry(db, enquiry, "en");
    expect(sent().map((mail) => /^To: (.*)\r$/m.exec(mail)?.[1])).toEqual(["<owner@example.com>", "<ada@example.com>"]);
    expect(sent()[1]).toContain("Auto-Submitted: auto-replied");
  });

  it("thanks nobody twice a day, but the owner still hears of every message", async () => {
    allow.mockResolvedValue(false);
    await mailEnquiry(db, enquiry, "en");
    expect(sent()).toHaveLength(1);
  });

  it("does nothing without a mailbox, and counts what fails instead of breaking the form", async () => {
    fetched.mockResolvedValue(answer({ error: "invalid_grant" }, 400));
    await mailEnquiry(db, enquiry, "en");
    expect(countError).toHaveBeenCalledOnce();
    account.findUnique.mockResolvedValue(null);
    fetched.mockClear();
    await mailEnquiry(db, enquiry, "en");
    expect(fetched).not.toHaveBeenCalled();
  });
});
