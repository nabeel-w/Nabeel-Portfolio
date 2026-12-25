import "server-only";
import type { EventType, PrismaClient } from "@/generated/prisma/client";
import { visitorHash } from "@/lib/visitor";
import { classify, deviceOf, isBot } from "./classify";

const DAILY_LIMIT = 400;

export type Hit = { type: EventType; path: string; referrer?: string; label?: string; value?: number };

/** Saves one event with no address, no cookie and no full referrer. Returns whether it was kept. */
export async function recordEvent(db: PrismaClient, headers: Headers, hit: Hit, now = new Date()): Promise<boolean> {
  // Local work and preview deployments share the live database, so they are not counted
  if (process.env.VERCEL_ENV !== "production") return false;
  // Promised on /privacy: people who ask not to be counted are not counted, whatever they do
  if (headers.get("sec-gpc") === "1" || headers.get("dnt") === "1") return false;
  const agent = headers.get("user-agent");
  const visitor = visitorHash(headers, now);
  if (!visitor || isBot(agent)) return false;
  const today = new Date(now.toISOString().slice(0, 10));
  if ((await db.analyticsEvent.count({ where: { visitorHash: visitor, createdAt: { gte: today } } })) >= DAILY_LIMIT) return false;
  await db.analyticsEvent.create({
    data: {
      type: hit.type,
      path: hit.path,
      label: hit.label,
      value: hit.value,
      visitorHash: visitor,
      // The daily code is all there is, so a visit and a visitor are the same thing here
      sessionHash: visitor,
      ...classify(hit.referrer ?? "", headers.get("host")),
      country: headers.get("x-vercel-ip-country"),
      device: deviceOf(agent!),
    },
  });
  return true;
}
