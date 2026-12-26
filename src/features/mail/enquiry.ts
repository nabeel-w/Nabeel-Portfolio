import "server-only";
import { getSite } from "@/features/content/queries";
import { countError } from "@/features/health/errors";
import type { PrismaClient } from "@/generated/prisma/client";
import type { Locale } from "@/i18n/locale";
import { allow } from "@/lib/rate-limit";
import { recipientHash } from "@/lib/visitor";
import { openMailbox } from "./gmail";
import { alertLetter, type Enquiry, thanksLetter } from "./letters";

const DAY = 86_400;

/** Tells the owner and thanks the sender. The message is already saved, so a mail that fails is only counted. */
export async function mailEnquiry(db: PrismaClient, enquiry: Enquiry, locale: Locale): Promise<void> {
  const failed = async (error: unknown) => {
    console.error("Email not sent", error);
    await countError(db, error, "email").catch(() => {});
  };
  try {
    const { name } = await getSite();
    const mailbox = await openMailbox(db, name);
    if (!mailbox) return;
    await mailbox.send(alertLetter(mailbox.email, enquiry)).catch(failed);
    // One a day for each address and 50 in all, so nobody can use the form to flood a stranger or the mailbox
    if (!(await allow(db, `mail|${recipientHash(enquiry.email)}`, 1, DAY)) || !(await allow(db, "mail|all", 50, DAY))) return;
    await mailbox.send(thanksLetter(enquiry, locale, name));
  } catch (error) {
    await failed(error);
  }
}
