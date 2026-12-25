import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteButton } from "@/components/admin/form";
import { PageTitle } from "@/components/admin/page-title";
import { deleteMilestone } from "@/features/admin/actions";
import { stageGerman } from "@/features/content/german";
import { requireAdmin } from "@/lib/session";
import { StageForm } from "./stage-form";

export const metadata: Metadata = { title: "Edit stage" };

const day = (date: Date | null) => date?.toISOString().slice(0, 10) ?? "";

export default async function EditStagePage({ params }: PageProps<"/admin/journey/[id]">) {
  const { db } = await requireAdmin();
  const { id } = await params;
  const stage = id === "new" ? null : await db.milestone.findUnique({ where: { id } });
  if (id !== "new" && !stage) notFound();
  return (
    <>
      <PageTitle title={stage ? "Edit stage" : "New stage"} />
      <StageForm
        stage={
          stage && {
            id: stage.id,
            order: stage.order,
            remote: stage.remote,
            visible: stage.visible,
            german: stageGerman.safeParse(stage.german).data ?? null,
            kind: stage.kind,
            title: stage.title,
            organisation: stage.organisation ?? "",
            city: stage.city ?? "",
            country: stage.country ?? "",
            startedAt: day(stage.startedAt),
            endedAt: day(stage.endedAt),
          }
        }
      />
      {stage && (
        <div className="mt-16 border-t pt-8">
          <DeleteButton action={deleteMilestone} id={stage.id} what="stage" />
        </div>
      )}
    </>
  );
}
