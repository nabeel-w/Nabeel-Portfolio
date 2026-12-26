import { siteUrl } from "@/lib/site-url";

export type Mail = { to: string; subject: string; text: string; html?: string; replyTo?: string; automatic?: boolean };

const lines = (text: string) =>
  (
    Buffer.from(text)
      .toString("base64")
      .match(/.{1,76}/g) ?? []
  ).join("\r\n");

/** Header text in pieces mail servers accept. Encoding everything else also means a line break can't start a new header. */
export function headerText(text: string): string {
  if (/^[\x20-\x7e]{0,60}$/.test(text) && !/=\?|["<>,:;@\\]/.test(text)) return text;
  const words: string[] = [""];
  for (const letter of text) {
    if (Buffer.byteLength(words.at(-1)! + letter) > 42) words.push("");
    words[words.length - 1] += letter;
  }
  return words.map((word) => `=?UTF-8?B?${Buffer.from(word).toString("base64")}?=`).join("\r\n ");
}

/** An address as it is, or nothing at all when it could smuggle in a second one. */
const address = (email: string) => {
  if (!/^[^\s<>,;:"()[\]\\]+@[^\s<>,;:"()[\]\\]+$/.test(email)) throw new Error("Not a safe address");
  return `<${email}>`;
};

/** A whole email as Gmail's send method wants it. */
export function encodeMail(mail: Mail, from: { name: string; email: string }): string {
  const part = (type: string, body: string) =>
    `Content-Type: ${type}; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${lines(body)}`;
  const boundary = "next-part-of-this-letter";
  const head = [
    `From: ${headerText(from.name)} ${address(from.email)}`,
    `To: ${address(mail.to)}`,
    mail.replyTo && `Reply-To: ${address(mail.replyTo)}`,
    `Subject: ${headerText(mail.subject)}`,
    // Tells holiday replies and other machines not to answer
    mail.automatic && "Auto-Submitted: auto-replied",
    "MIME-Version: 1.0",
  ].filter(Boolean);
  const body = mail.html
    ? `Content-Type: multipart/alternative; boundary="${boundary}"\r\n\r\n--${boundary}\r\n${part("text/plain", mail.text)}\r\n--${boundary}\r\n${part("text/html", mail.html)}\r\n--${boundary}--`
    : part("text/plain", mail.text);
  return Buffer.from(`${head.join("\r\n")}\r\n${body}`).toString("base64url");
}

export const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The site's dark look with what mail programs can show: tables, inline styles and the nearest typewriter font. */
export function letterHtml({ lang, title, paragraphs, small, link, name }: LetterText): string {
  const font = "font-family:'Special Elite','Courier Prime','Courier New',Courier,monospace";
  const text = (body: string, style: string) => `<p style="margin:0 0 18px;${font};${style}">${escapeHtml(body)}</p>`;
  return `<!doctype html>
<html lang="${lang}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="dark"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;background:#050a07">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#050a07" style="background:#050a07"><tr><td align="center" style="padding:32px 20px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px"><tr><td>
<p style="margin:0 0 28px;${font};font-size:17px;color:#eef2ea"><img src="${siteUrl("/art/logo.png")}" width="40" height="40" alt="" style="border:0;vertical-align:middle;margin-right:12px">${escapeHtml(name)}</p>
<img src="${siteUrl("/art/wave.gif")}" width="210" height="280" alt="" style="display:block;border:0;margin:0 0 24px">
<h1 style="margin:0 0 20px;${font};font-size:30px;line-height:1.15;font-weight:normal;color:#4dff88">${escapeHtml(title)}</h1>
${paragraphs.map((body) => text(body, "font-size:17px;line-height:1.6;color:#eef2ea")).join("\n")}
<p style="margin:28px 0 36px"><a href="${escapeHtml(link.href)}" style="display:inline-block;padding:13px 22px;background:#4dff88;border-radius:4px;${font};font-size:17px;color:#041208;text-decoration:none">${escapeHtml(link.label)}</a></p>
<div style="border-top:1px solid #24382b;padding-top:20px">
${text(small, "font-size:14px;line-height:1.6;color:#a3b5a8")}
<p style="margin:0;${font};font-size:14px"><a href="${siteUrl(lang === "de" ? "/de" : "/")}" style="color:#a3b5a8">${escapeHtml(name)}</a></p>
</div>
</td></tr></table>
</td></tr></table>
</body>
</html>`;
}

export type LetterText = {
  lang: string;
  title: string;
  paragraphs: string[];
  small: string;
  link: { href: string; label: string };
  name: string;
};
