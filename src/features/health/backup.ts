/**
 * Nightly copy of everything written in the admin, kept in the private Blob store outside media/, so no address leads to it.
 * It has no "server-only" import because the restore script uses it too.
 */
import type { PrismaClient } from "../../generated/prisma/client";

/** Parents before children, so rows can go back in this order. */
export const SAVED = [
  "Asset",
  "Tag",
  "Technology",
  "Series",
  "Project",
  "ProjectMedia",
  "ProjectTag",
  "ProjectTechnology",
  "ProjectRevision",
  "Post",
  "PostTag",
  "PostRevision",
  "Milestone",
  "Page",
  "Section",
  "PageRevision",
  "SiteSettings",
  "AnalyticsDaily",
] as const;
/** Logins, messages and single visits. Copies of them would outlive what /privacy promises. */
export const LEFT_OUT = [
  "user",
  "session",
  "account",
  "verification",
  "rate_limit",
  "ContactSubmission",
  "AnalyticsEvent",
  "AnalyticsDailyDim",
];

export type Backup = { takenAt: string; tables: Partial<Record<(typeof SAVED)[number], unknown[]>> };
type Database = Pick<PrismaClient, "$queryRawUnsafe">;

export const backupKey = (day: Date) => `backups/${day.toISOString().slice(0, 10)}.json`;

/** One statement, so every table is copied at the same moment. */
export async function takeBackup(db: Database, now: Date): Promise<Backup> {
  const columns = SAVED.map((table) => `(SELECT coalesce(json_agg(t), '[]') FROM "${table}" t) AS "${table}"`);
  const [tables] = await db.$queryRawUnsafe<Backup["tables"][]>(`SELECT ${columns.join(", ")}`);
  return { takenAt: now.toISOString(), tables };
}

/** Puts missing rows back and never changes one that is there. Returns how many came back. */
export async function restoreBackup(db: Database, backup: Backup): Promise<Record<string, number>> {
  const back: Record<string, number> = {};
  for (const table of SAVED) {
    const rows = await db.$queryRawUnsafe<unknown[]>(
      `INSERT INTO "${table}" SELECT * FROM json_populate_recordset(null::"${table}", $1::json) ON CONFLICT DO NOTHING RETURNING 1`,
      JSON.stringify(backup.tables[table] ?? []),
    );
    back[table] = rows.length;
  }
  return back;
}
