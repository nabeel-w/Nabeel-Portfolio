import type { Metadata } from "next";
import { PageTitle, RowList } from "@/components/admin/page-title";
import { period } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const { db } = await requireAdmin();
  const projects = await db.project.findMany({ orderBy: [{ order: "asc" }, { createdAt: "desc" }] });
  return (
    <>
      <PageTitle title="Projects" add={{ href: "/admin/projects/new", label: "Add a project" }}>
        In the order they appear on the site. The first one gets the big spot.
      </PageTitle>
      <RowList
        empty="No projects yet."
        rows={projects.map((p) => ({
          href: `/admin/projects/${p.id}`,
          title: p.title,
          note: period(p.startedAt, p.endedAt) ?? "No dates",
          state: p.status === "PUBLISHED" ? "Published" : "Draft",
        }))}
      />
    </>
  );
}
