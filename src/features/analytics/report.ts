import "server-only";
import { SPAM, SPAM_DAYS } from "@/features/contact/spam";
import type { PrismaClient } from "@/generated/prisma/client";
import { HOME_TIME_ZONE } from "@/lib/dates";

const DAY = 86_400_000;
export const KEEP_DAYS = 90;

const utcDay = (date: Date) => new Date(date.toISOString().slice(0, 10));
const homeDay = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: HOME_TIME_ZONE }).format(date);

/** Safe to run twice: whole days are recounted from the visits that are still kept, then old visits go. */
export async function rollUp(db: PrismaClient, now: Date) {
  const today = utcDay(now);
  const oldest = new Date(today.getTime() - KEEP_DAYS * DAY);
  const [days, removed] = await db.$transaction([
    db.$executeRaw`
      INSERT INTO "AnalyticsDaily" ("id", "day", "path", "pageviews", "visitors")
      SELECT gen_random_uuid()::text, "createdAt"::date, "path", count(*)::int, count(DISTINCT "visitorHash")::int
      FROM "AnalyticsEvent" WHERE "type" = 'PAGEVIEW' AND "createdAt" < ${today}
      GROUP BY 2, 3
      ON CONFLICT ("day", "path") DO UPDATE SET "pageviews" = EXCLUDED."pageviews", "visitors" = EXCLUDED."visitors"`,
    db.analyticsEvent.deleteMany({ where: { createdAt: { lt: oldest } } }),
    db.analyticsDailyDim.deleteMany({ where: { dim: "error", day: { lt: oldest } } }),
    db.contactSubmission.deleteMany({
      where: { source: { startsWith: SPAM }, createdAt: { lt: new Date(now.getTime() - SPAM_DAYS * DAY) } },
    }),
    db.rateLimit.deleteMany({ where: { lastRequest: { lt: BigInt(now.getTime() - DAY) } } }),
  ]);
  return { days, removed: removed.count };
}

export type DayCount = { day: string; views: number; visitors: number };
type Row = { key: string; count: number };

export async function getReport(db: PrismaClient, days: number, now: Date) {
  const from = new Date(now.getTime() - (days - 1) * DAY);
  const first = homeDay(from);
  // A day earlier than needed covers any time zone; the exact cut is made on the home calendar below
  const since = new Date(from.getTime() - DAY);
  const [daily, pages, sources, countries, devices, clicks, reads, past, today] = await Promise.all([
    db.$queryRaw<DayCount[]>`
      SELECT to_char("createdAt" AT TIME ZONE 'UTC' AT TIME ZONE ${HOME_TIME_ZONE}, 'YYYY-MM-DD') AS day, count(*)::int AS views, count(DISTINCT "visitorHash")::int AS visitors
      FROM "AnalyticsEvent" WHERE "type" = 'PAGEVIEW' AND "createdAt" >= ${since} GROUP BY 1 ORDER BY 1`,
    db.$queryRaw<Row[]>`
      SELECT "path" AS key, count(*)::int AS count FROM "AnalyticsEvent" WHERE "type" = 'PAGEVIEW' AND "createdAt" >= ${from} GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 10`,
    db.$queryRaw<Row[]>`
      SELECT coalesce("referrer", 'Typed in or unknown') AS key, count(DISTINCT "visitorHash")::int AS count FROM "AnalyticsEvent" WHERE "type" = 'PAGEVIEW' AND "createdAt" >= ${from} GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 10`,
    db.$queryRaw<Row[]>`
      SELECT coalesce("country", '') AS key, count(DISTINCT "visitorHash")::int AS count FROM "AnalyticsEvent" WHERE "createdAt" >= ${from} GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 10`,
    db.$queryRaw<Row[]>`
      SELECT coalesce("device", 'Unknown') AS key, count(DISTINCT "visitorHash")::int AS count FROM "AnalyticsEvent" WHERE "createdAt" >= ${from} GROUP BY 1 ORDER BY 2 DESC, 1`,
    db.$queryRaw<Row[]>`
      SELECT "label" AS key, count(*)::int AS count FROM "AnalyticsEvent" WHERE "type" IN ('REPO_CLICK', 'DEMO_CLICK', 'OUTBOUND_CLICK', 'CV_DOWNLOAD') AND "label" IS NOT NULL AND "createdAt" >= ${from} GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 10`,
    db.$queryRaw<Row[]>`
      SELECT "path" AS key, count(DISTINCT "visitorHash")::int AS count FROM "AnalyticsEvent" WHERE "type" = 'POST_READ' AND "value" = 100 AND "createdAt" >= ${from} GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 10`,
    db.analyticsDaily.aggregate({ _sum: { pageviews: true }, where: { day: { lt: utcDay(now) } } }),
    db.analyticsEvent.count({ where: { type: "PAGEVIEW", createdAt: { gte: utcDay(now) } } }),
  ]);
  const filled = fillDays(daily, first, days);
  return { daily: filled, pages, sources, countries, devices, clicks, reads, allTime: (past._sum.pageviews ?? 0) + today };
}

/** One entry per calendar day, so quiet days show as gaps instead of vanishing. */
export function fillDays(rows: DayCount[], first: string, days: number): DayCount[] {
  const found = new Map(rows.map((row) => [row.day, row]));
  const start = Date.parse(first);
  return Array.from({ length: days }, (_, i) => {
    const day = new Date(start + i * DAY).toISOString().slice(0, 10);
    return found.get(day) ?? { day, views: 0, visitors: 0 };
  });
}
