import type { Locale } from "@/i18n/locale";
import { localPath } from "@/i18n/locale";
import { siteUrl } from "@/lib/site-url";
import { letterHtml, type Mail } from "./message";

export type Enquiry = { name: string; email: string; message: string };

/** To the owner. Replying goes straight to the person who wrote. */
export const alertLetter = (to: string, { name, email, message }: Enquiry): Mail => ({
  to,
  replyTo: email,
  subject: `New message from ${name.slice(0, 60)}`,
  text: `${name} (${email}) wrote through your website:\n\n${message}\n\nReply to this email to answer them. All messages: ${siteUrl("/admin/messages")}`,
});

/**
 * To the person who wrote. Anyone can type anyone's address into the form, so this never repeats
 * what was typed: a name is only used when it looks like one, or the site could send out other people's adverts.
 */
export function thanksLetter({ name, email }: Pick<Enquiry, "name" | "email">, locale: Locale, owner: string): Mail {
  const called = /^[\p{L}\p{M}'’ -]{1,40}$/u.test(name) ? name : null;
  const text = {
    en: {
      subject: "I got your message",
      title: called ? `Got it, ${called}.` : "Got it.",
      paragraphs: ["Thank you for writing. Your message is saved, and I'll read it myself.", "I'll answer you at this address."],
      small: "My website sent this for me. If you didn't write to me, someone typed your address by mistake and you can ignore this.",
      label: "See my projects",
    },
    de: {
      subject: "Deine Nachricht ist angekommen",
      title: called ? `Angekommen, ${called}.` : "Angekommen.",
      paragraphs: [
        "Danke, dass du mir schreibst. Deine Nachricht ist gespeichert, und ich lese sie selbst.",
        "Ich antworte dir an diese Adresse.",
      ],
      small:
        "Diese E-Mail hat meine Website für mich verschickt. Falls du mir gar nicht geschrieben hast, hat sich jemand bei der Adresse vertippt. Dann kannst du sie ignorieren.",
      label: "Zu meinen Projekten",
    },
  }[locale];
  const link = { href: siteUrl(localPath(locale, "/#work")), label: text.label };
  return {
    to: email,
    subject: text.subject,
    automatic: true,
    text: [text.title, ...text.paragraphs, `${link.label}: ${link.href}`, text.small, owner].join("\n\n"),
    html: letterHtml({ lang: locale, title: text.title, paragraphs: text.paragraphs, small: text.small, link, name: owner }),
  };
}
