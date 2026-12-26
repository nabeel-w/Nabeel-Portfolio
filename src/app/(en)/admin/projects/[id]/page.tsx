import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteButton } from "@/components/admin/form";
import { PageTitle } from "@/components/admin/page-title";
import { buttonVariants } from "@/components/ui/button";
import { deleteProject } from "@/features/admin/actions";
import { getLibrary } from "@/features/admin/library";
import { projectTexts } from "@/features/admin/schemas";
import { projectGerman } from "@/features/content/german";
import { longDateTime } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";
import { cn } from "@/lib/utils";
import { ProjectForm } from "./project-form";

export const metadata: Metadata = { title: "Edit project" };

const day = (date: Date | null) => date?.toISOString().slice(0, 10) ?? "";

export default async function EditProjectPage({ params, searchParams }: PageProps<"/admin/projects/[id]">) {
  const { db } = await requireAdmin();
  const { id } = await params;
  const { version } = await searchParams;
  const [project, last, library] = await Promise.all([
    id === "new"
      ? null
      : db.project.findUnique({
          where: { id },
          include: {
            technologies: { orderBy: { order: "asc" }, include: { technology: true } },
            revisions: { orderBy: { createdAt: "desc" } },
          },
        }),
    db.project.aggregate({ _max: { order: true } }),
    getLibrary(db),
  ]);
  if (id !== "new" && !project) notFound();
  // An older version only fills the form. It reaches the site when the owner saves it
  const older = project?.revisions.find((r) => r.id === version);
  const texts = older ? projectTexts.parse(older.snapshot) : project;

  return (
    <>
      <PageTitle title={project ? "Edit project" : "New project"}>
        {older &&
          `These are the texts from before ${longDateTime(older.createdAt.toISOString())}. Save to bring them back, or leave without saving.`}
      </PageTitle>
      <ProjectForm
        key={`${id}-${older?.id ?? ""}`}
        library={library}
        nextOrder={(last._max.order ?? -1) + 1}
        project={
          project &&
          texts && {
            id: project.id,
            version: project.updatedAt.toISOString(),
            live: project.status === "PUBLISHED",
            coverId: project.coverId,
            order: project.order,
            german: projectGerman.safeParse(texts.german).data ?? null,
            title: texts.title,
            slug: project.slug,
            tagline: texts.tagline ?? "",
            summary: texts.summary ?? "",
            body: texts.body ?? "",
            role: texts.role ?? "",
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
        <div className="mt-16 grid max-w-[42rem] gap-10 border-t pt-8">
          {project.revisions.length > 0 && (
            <section aria-labelledby="versions">
              <h2 id="versions" className="mb-4 text-xl">
                Older versions
              </h2>
              <ul className="border-t">
                {project.revisions.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-4 border-b py-3">
                    <span>Before {longDateTime(r.createdAt.toISOString())}</span>
                    <Link href={`?version=${r.id}`} className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4 text-base")}>
                      Open in the form
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <DeleteButton action={deleteProject} id={project.id} what="project" />
        </div>
      )}
    </>
  );
}
