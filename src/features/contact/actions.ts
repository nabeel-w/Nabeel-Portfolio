"use server";

import { headers } from "next/headers";
import { recordEvent } from "@/features/analytics/record";
import { getDb } from "@/lib/db";
import { allow } from "@/lib/rate-limit";
import { senderHash } from "@/lib/visitor";
import { type ContactState, contactSchema } from "./schema";

const THANKS: ContactState = { ok: true, message: "Got it, thank you. I'll write back to your email." };

/** Public: anyone can call this. */
export async function sendMessage(_previous: ContactState, form: FormData): Promise<ContactState> {
  const values = Object.fromEntries(["name", "email", "message"].map((key) => [key, String(form.get(key) ?? "")]));
  // People can't see this field, so only a bot fills it in. It gets the same answer as everyone else.
  if (form.get("website")) return THANKS;

  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { ok: false, message: "Not sent yet. Check the marked fields.", errors, values };
  }

  const unavailable: ContactState = { ok: false, message: "That didn't go through. Try again, or write to me on LinkedIn.", values };
  const db = getDb();
  if (!db) return unavailable;
  try {
    const requestHeaders = await headers();
    if (!(await allow(db, `contact|${senderHash(requestHeaders)}`, 5, 3600)))
      return { ok: false, message: "That's a lot of messages. Try again in an hour, or write to me on LinkedIn.", values };
    await db.contactSubmission.create({ data: parsed.data });
    await recordEvent(db, requestHeaders, { type: "CONTACT_SUBMIT", path: "/" });
    return THANKS;
  } catch (error) {
    console.error("Contact form failed", error);
    return unavailable;
  }
}
