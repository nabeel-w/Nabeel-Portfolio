import { requireAdmin } from "@/lib/session";

/** Daily totals per page, which are kept after single visits are deleted. Paths can only hold letters, digits, - _ and /. */
export async function GET() {
  const { db } = await requireAdmin();
  const rows = await db.analyticsDaily.findMany({ orderBy: [{ day: "asc" }, { path: "asc" }] });
  const csv = [
    "day,page,views,visitors",
    ...rows.map((r) => [r.day.toISOString().slice(0, 10), r.path, r.pageviews, r.visitors].join(",")),
  ].join("\r\n");
  return new Response(csv + "\r\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="visitors.csv"',
      "Cache-Control": "no-store",
    },
  });
}
