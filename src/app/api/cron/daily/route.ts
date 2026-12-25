import { createHash, timingSafeEqual } from "node:crypto";
import { rollUp } from "@/features/analytics/report";
import { getDb } from "@/lib/db";

const digest = (text: string) => createHash("sha256").update(text).digest();

/** Vercel calls this every night with the secret. It keeps daily totals and deletes single visits after 90 days. */
export async function GET(request: Request) {
  const given = request.headers.get("authorization") ?? "";
  const secret = process.env.CRON_SECRET;
  if (!secret || !timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) return new Response("Unauthorized", { status: 401 });
  const db = getDb();
  return Response.json(db ? await rollUp(db, new Date()) : { skipped: "no database" });
}
