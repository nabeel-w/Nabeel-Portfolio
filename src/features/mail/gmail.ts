import "server-only";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { env } from "@/lib/env";
import { siteUrl } from "@/lib/site-url";
import { encodeMail, type Mail } from "./message";

/** Sending only. The site can never read the mailbox. */
const SEND = "https://www.googleapis.com/auth/gmail.send";
const TOKEN = "https://oauth2.googleapis.com/token";
/** The one connected mailbox lives beside the logins, which backups leave out. Better Auth has no provider of this name. */
const ROW = "gmail";
const callback = () => siteUrl("/api/gmail/callback");

export const gmailReady = () => Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.BETTER_AUTH_SECRET);

const key = () => Buffer.from(hkdfSync("sha256", env.BETTER_AUTH_SECRET!, "", "gmail refresh token", 32));

/** A copy of the database alone must not be enough to send mail as the owner. */
export function lock(text: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}
export function unlock(locked: string): string {
  const data = Buffer.from(locked, "base64");
  const decipher = createDecipheriv("aes-256-gcm", key(), data.subarray(0, 12), { authTagLength: 16 });
  decipher.setAuthTag(data.subarray(12, 28));
  return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString("utf8");
}

async function ask<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, { method: "POST", signal: AbortSignal.timeout(10_000), cache: "no-store", ...init });
  const body = await response.json().catch(() => ({}));
  if (response.ok) return body as T;
  // Sign-in answers { error: "invalid_grant" }, Gmail answers { error: { message } }
  const reason = typeof body.error === "string" ? body.error : (body.error?.message ?? "no reason given");
  throw new Error(`Google said ${response.status}, ${reason}`);
}

const app = () => ({ client_id: env.GOOGLE_CLIENT_ID!, client_secret: env.GOOGLE_CLIENT_SECRET! });

/** Google's page that asks the owner. `prompt=consent` makes it hand out a lasting token every time. */
export const consentUrl = (state: string) =>
  `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID!,
    redirect_uri: callback(),
    response_type: "code",
    scope: `openid email ${SEND}`,
    access_type: "offline",
    prompt: "consent",
    state,
  })}`;

/** Swaps the code Google sent back for a lasting token and keeps it locked. */
export async function connect(db: PrismaClient, userId: string, code: string): Promise<void> {
  const tokens = await ask<{ refresh_token?: string; scope?: string; id_token?: string }>(TOKEN, {
    body: new URLSearchParams({ ...app(), code, grant_type: "authorization_code", redirect_uri: callback() }),
  });
  // The owner can untick the permission on Google's page
  if (!tokens.refresh_token || !tokens.scope?.split(" ").includes(SEND)) throw new Error("Google gave no permission to send");
  // Straight from Google over HTTPS, so the signature needs no second check
  const { email } = JSON.parse(Buffer.from(tokens.id_token!.split(".")[1], "base64url").toString()) as { email: string };
  const data = { providerId: ROW, accountId: email, userId, scope: SEND, refreshToken: lock(tokens.refresh_token) };
  await db.account.upsert({ where: { id: ROW }, create: { id: ROW, ...data }, update: data });
}

export async function connectedAddress(db: PrismaClient): Promise<string | null> {
  return (await db.account.findUnique({ where: { id: ROW }, select: { accountId: true } }))?.accountId ?? null;
}

export async function disconnect(db: PrismaClient): Promise<void> {
  const row = await db.account.findUnique({ where: { id: ROW } });
  if (!row) return;
  await db.account.delete({ where: { id: ROW } });
  // Best effort: an old token may already be dead, and the owner can also remove the app in their Google account
  try {
    await ask("https://oauth2.googleapis.com/revoke", { body: new URLSearchParams({ token: unlock(row.refreshToken!) }) });
  } catch (error) {
    console.error("Google kept the old permission", error);
  }
}

/** Null when no mailbox is connected. Throws when Google no longer accepts the connection. */
export async function openMailbox(db: PrismaClient, name: string) {
  if (!gmailReady()) return null;
  const row = await db.account.findUnique({ where: { id: ROW } });
  if (!row?.refreshToken) return null;
  const { access_token } = await ask<{ access_token: string }>(TOKEN, {
    body: new URLSearchParams({ ...app(), refresh_token: unlock(row.refreshToken), grant_type: "refresh_token" }),
  });
  return {
    email: row.accountId,
    send: (mail: Mail) =>
      ask("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
        headers: { authorization: `Bearer ${access_token}`, "content-type": "application/json" },
        body: JSON.stringify({ raw: encodeMail(mail, { name, email: row.accountId }) }),
      }),
  };
}
