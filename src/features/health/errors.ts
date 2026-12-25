import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";

/** A broken page can fail in many ways. Past this many different ones a day, new ones are only logged. */
const DAILY_KINDS = 50;
const utcDay = (date: Date) => new Date(date.toISOString().slice(0, 10));

/** What broke, in one line, without anything a visitor typed: quoted text, addresses, codes and numbers are taken out. */
export function describeError(error: unknown, route: string): string {
  const { name, message, code } =
    error instanceof Error ? (error as Error & { code?: unknown }) : { name: "Error", message: "", code: null };
  // Prisma repeats the whole query first and says what went wrong on the last line
  const reason = (message.trim().split("\n").at(-1) ?? "")
    .replace(/"[^"]*"|'[^']*'|`[^`]*`/g, "…")
    .replace(/\S*(?:@|:\/\/)\S*/g, "…")
    .replace(/\S*\d\S*/g, "…")
    .slice(0, 160);
  return `${route}: ${[name, typeof code === "string" && code, reason].filter(Boolean).join(" ")}`.slice(0, 300);
}

/** Counts a server error for today. Nothing about the visitor is kept. */
export async function countError(db: PrismaClient, error: unknown, route: string, now = new Date()): Promise<void> {
  // Local work and previews share the live database
  if (process.env.VERCEL_ENV !== "production") return;
  const [day, dim, key] = [utcDay(now), "error", describeError(error, route)];
  const known = await db.analyticsDailyDim.updateMany({ where: { day, dim, key }, data: { pageviews: { increment: 1 } } });
  if (known.count || (await db.analyticsDailyDim.count({ where: { day, dim } })) >= DAILY_KINDS) return;
  await db.analyticsDailyDim.upsert({
    where: { day_dim_key: { day, dim, key } },
    create: { day, dim, key, pageviews: 1 },
    update: { pageviews: { increment: 1 } },
  });
}

/** What broke in the last seven days, most recent first. */
export async function recentErrors(db: PrismaClient, now: Date) {
  const rows = await db.analyticsDailyDim.groupBy({
    by: ["key"],
    where: { dim: "error", day: { gte: new Date(utcDay(now).getTime() - 6 * 86_400_000) } },
    _sum: { pageviews: true },
    _max: { day: true },
    orderBy: { _max: { day: "desc" } },
    take: 10,
  });
  return rows.map((row) => ({ what: row.key, times: row._sum.pageviews ?? 0, last: row._max.day! }));
}
