"use client";

import { AdminForm, CheckField, FormStatus, SelectField, SubmitButton, TextField } from "@/components/admin/form";
import { saveMilestone } from "@/features/admin/actions";

type Stage = { id: string; order: number; remote: boolean; visible: boolean } & Record<
  "kind" | "title" | "organisation" | "city" | "country" | "startedAt" | "endedAt",
  string
>;

export function StageForm({ stage }: { stage: Stage | null }) {
  return (
    <AdminForm action={saveMilestone} className="grid max-w-[42rem] gap-7">
      {stage && <input type="hidden" name="id" value={stage.id} />}
      <TextField name="title" label="Job, degree or move" defaultValue={stage?.title} autoFocus={!stage} />
      <TextField name="organisation" label="Where (company or university)" defaultValue={stage?.organisation} />
      <div className="grid gap-7 sm:grid-cols-2">
        <SelectField
          name="kind"
          label="Kind"
          defaultValue={stage?.kind ?? "WORK"}
          options={[
            ["WORK", "Work"],
            ["EDUCATION", "Education"],
            ["PLACE", "Place"],
          ]}
        />
        <TextField
          name="order"
          label="Position"
          type="number"
          min={0}
          defaultValue={stage?.order ?? 0}
          hint="The lowest number comes first."
        />
        <TextField name="city" label="City" defaultValue={stage?.city} />
        <TextField name="country" label="Country" defaultValue={stage?.country} />
        <TextField name="startedAt" label="Started" type="date" defaultValue={stage?.startedAt} hint="Empty means it is coming up." />
        <TextField name="endedAt" label="Ended" type="date" defaultValue={stage?.endedAt} hint="Empty means it is now." />
      </div>
      <div className="flex flex-wrap gap-x-10">
        <CheckField name="remote" label="Remote" defaultChecked={stage?.remote} />
        <CheckField name="visible" label="Show on the site" defaultChecked={stage?.visible ?? true} />
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <SubmitButton data-save="">Save</SubmitButton>
        <FormStatus />
      </div>
    </AdminForm>
  );
}
