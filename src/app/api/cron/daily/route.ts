import { createHash, timingSafeEqual } from "node:crypto";
import { rollUp } from "@/features/analytics/report";
import { saveBackup } from "@/features/health/nightly";
import { getDb } from "@/lib/db";

const digest = (text: string) => createHash("sha256").update(text).digest();

/** Vercel calls this every night with the secret. It keeps daily totals, deletes single visits after 90 days and saves a backup. */
export async function GET(request: Request) {
  const given = request.headers.get("authorization") ?? "";
  const secret = process.env.CRON_SECRET;
  if (!secret || !timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) return new Response("Unauthorized", { status: 401 });
  const db = getDb();
  if (!db) return Response.json({ skipped: "no database" });
  const now = new Date();
  const totals = await rollUp(db, now);
  return Response.json({ ...totals, backup: await saveBackup(db, now) });
}
