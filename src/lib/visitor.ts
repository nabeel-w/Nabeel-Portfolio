import "server-only";
import { createHmac } from "node:crypto";

/** Vercel sets this header itself, so a visitor can't fake it there. */
const address = (headers: Headers) => headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";

const digest = (value: string) => {
  const salt = process.env.ANALYTICS_SALT;
  return salt ? createHmac("sha256", salt).update(value).digest("hex").slice(0, 32) : null;
};

/** Stands in for a visitor for one UTC day. Tomorrow the same person gets a new one. Null when no salt is set. */
export const visitorHash = (headers: Headers, now: Date) =>
  digest(["visitor", now.toISOString().slice(0, 10), address(headers), headers.get("user-agent") ?? ""].join("|"));

/** For limits only: who is sending too much, without keeping the address itself. */
export const senderHash = (headers: Headers) => digest(`sender|${address(headers)}`) ?? "all";

/** For limits only: who already got a thank-you today. */
export const recipientHash = (email: string) => digest(`recipient|${email.toLowerCase()}`) ?? "all";
