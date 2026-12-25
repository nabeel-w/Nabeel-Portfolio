import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteButton } from "@/components/admin/form";
import { PageTitle } from "@/components/admin/page-title";
import { deleteProject } from "@/features/admin/actions";
import { getLibrary } from "@/features/admin/library";
import { projectGerman } from "@/features/content/german";
import { requireAdmin } from "@/lib/session";
import { ProjectForm } from "./project-form";

export const metadata: Metadata = { title: "Edit project" };

const day = (date: Date | null) => date?.toISOString().slice(0, 10) ?? "";

export default async function EditProjectPage({ params }: PageProps<"/admin/projects/[id]">) {
  const { db } = await requireAdmin();
  const { id } = await params;
  const [project, last, library] = await Promise.all([
    id === "new"
      ? null
      : db.project.findUnique({ where: { id }, include: { technologies: { orderBy: { order: "asc" }, include: { technology: true } } } }),
    db.project.aggregate({ _max: { order: true } }),
    getLibrary(db),
  ]);
  if (id !== "new" && !project) notFound();

  return (
    <>
      <PageTitle title={project ? "Edit project" : "New project"} />
      <ProjectForm
        key={id}
        library={library}
        nextOrder={(last._max.order ?? -1) + 1}
        project={
          project && {
            id: project.id,
            version: project.updatedAt.toISOString(),
            live: project.status === "PUBLISHED",
            coverId: project.coverId,
            order: project.order,
            german: projectGerman.safeParse(project.german).data ?? null,
            title: project.title,
            slug: project.slug,
            tagline: project.tagline ?? "",
            summary: project.summary ?? "",
            body: project.body ?? "",
            role: project.role ?? "",
            stage: project.stage,
            startedAt: day(project.startedAt),
            endedAt: day(project.endedAt),
            repoUrl: project.repoUrl ?? "",
            liveUrl: project.liveUrl ?? "",
            technologies: project.technologies.map((t) => t.technology.name).join(", "),
          }
        }
      />
      {project && (
        <div className="mt-16 border-t pt-8">
          <DeleteButton action={deleteProject} id={project.id} what="project" />
        </div>
      )}
    </>
  );
}
