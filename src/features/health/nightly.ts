import "server-only";
import { del, put } from "@vercel/blob";
import type { PrismaClient } from "@/generated/prisma/client";
import { usesBlob } from "@/features/media/storage";
import { backupKey, takeBackup } from "./backup";

const DAY = 86_400_000;
const KEEP = 30;

/** Saves tonight's backup, drops the ones older than 30 days and notes when it last worked. */
export async function saveBackup(db: PrismaClient, now: Date) {
  // Only the live site: other places share its database, and maybe its store
  if (process.env.VERCEL_ENV !== "production" || !usesBlob()) return { skipped: "not the live site" };
  const backup = await takeBackup(db, now);
  const body = JSON.stringify(backup);
  await put(backupKey(now), body, { access: "private", contentType: "application/json", addRandomSuffix: false, allowOverwrite: true });
  const old = Array.from({ length: 7 }, (_, i) => backupKey(new Date(now.getTime() - (KEEP + i) * DAY)));
  await del(old);
  const [day, dim, key] = [new Date(now.toISOString().slice(0, 10)), "backup", "content"];
  await db.analyticsDailyDim.upsert({ where: { day_dim_key: { day, dim, key } }, create: { day, dim, key }, update: {} });
  return { bytes: body.length };
}

export async function lastBackup(db: PrismaClient): Promise<Date | null> {
  return (await db.analyticsDailyDim.aggregate({ where: { dim: "backup" }, _max: { day: true } }))._max.day;
}

/** The date is midnight, so three days means two nights in a row went wrong. */
export const isLate = (last: Date | null, now: Date) => last !== null && now.getTime() - last.getTime() > 3 * DAY;
