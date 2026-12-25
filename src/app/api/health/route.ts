import { connection } from "next/server";
import { isLate, lastBackup } from "@/features/health/nightly";
import { getDb } from "@/lib/db";

/** Asked every hour by .github/workflows/watch.yml. Says only whether things work, never why not. */
export async function GET() {
  await connection();
  const db = getDb();
  const state = { database: !db ? "none" : "ok", backup: "ok" };
  if (db)
    try {
      if (isLate(await lastBackup(db), new Date())) state.backup = "late";
    } catch (error) {
      console.error("Health check failed", error);
      state.database = "down";
    }
  const ok = state.database !== "down" && state.backup === "ok";
  // The minute at the CDN keeps a flood of requests away from the database
  return Response.json({ ok, ...state }, { status: ok ? 200 : 503, headers: { "Cache-Control": ok ? "public, s-maxage=60" : "no-store" } });
}
