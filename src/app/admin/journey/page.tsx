import type { Metadata } from "next";
import { PageTitle, RowList } from "@/components/admin/page-title";
import { period } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Journey" };

export default async function JourneyPage() {
  const { db } = await requireAdmin();
  const stages = await db.milestone.findMany({ orderBy: { order: "asc" } });
  return (
    <>
      <PageTitle title="Journey" add={{ href: "/admin/journey/new", label: "Add a stage" }}>
        Jobs, studies and moves. A stage with no start date is your next one. One with a start and no end is where you are now.
      </PageTitle>
      <RowList
        empty="No stages yet."
        rows={stages.map((s) => ({
          href: `/admin/journey/${s.id}`,
          title: s.title,
          note: [s.organisation, period(s.startedAt, s.endedAt) ?? "coming up"].filter(Boolean).join(", "),
          state: s.visible ? "Shown" : "Hidden",
        }))}
      />
    </>
  );
}
