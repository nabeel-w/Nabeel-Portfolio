"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { recordEvent } from "@/features/analytics/record";
import { mailEnquiry } from "@/features/mail/enquiry";
import { ui } from "@/i18n/ui";
import { getDb } from "@/lib/db";
import { allow } from "@/lib/rate-limit";
import { senderHash } from "@/lib/visitor";
import { type ContactState, contactSchema } from "./schema";

/** Public: anyone can call this. */
export async function sendMessage(_previous: ContactState, form: FormData): Promise<ContactState> {
  const locale = form.get("locale") === "de" ? "de" : "en";
  const text = ui[locale].contact;
  const thanks: ContactState = { ok: true, message: text.thanks };
  const values = Object.fromEntries(["name", "email", "message"].map((key) => [key, String(form.get(key) ?? "")]));
  // People can't see this field, so only a bot fills it in. It gets the same answer as everyone else.
  if (form.get("website")) return thanks;

  const parsed = contactSchema(locale).safeParse(values);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { ok: false, message: text.marked, errors, values };
  }

  const unavailable: ContactState = { ok: false, message: text.failed, values };
  const db = getDb();
  if (!db) return unavailable;
  try {
    const requestHeaders = await headers();
    if (!(await allow(db, `contact|${senderHash(requestHeaders)}`, 5, 3600))) return { ok: false, message: text.tooMany, values };
    await db.contactSubmission.create({ data: parsed.data });
    await recordEvent(db, requestHeaders, { type: "CONTACT_SUBMIT", path: "/" });
    // Nobody waits for the mail server
    after(() => mailEnquiry(db, parsed.data, locale));
    return thanks;
  } catch (error) {
    console.error("Contact form failed", error);
    return unavailable;
  }
}
