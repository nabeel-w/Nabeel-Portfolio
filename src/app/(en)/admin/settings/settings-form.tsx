"use client";

import { AdminForm, FormStatus, SubmitButton, TextArea, TextField, useAdminForm } from "@/components/admin/form";
import { Input } from "@/components/ui/input";
import { saveSettings } from "@/features/admin/actions";
import { GermanSection } from "@/components/admin/german-section";
import type { SiteGerman } from "@/features/content/german";
import type { Site } from "@/features/content/queries";
import { CvField } from "./cv-field";

function SocialsError() {
  const error = useAdminForm().state?.errors?.socials;
  return error ? <p className="text-destructive">{error}</p> : null;
}

export function SettingsForm({ site, german }: { site: Site; german: SiteGerman | null }) {
  const rows = [...site.socials, { label: "", url: "" }, { label: "", url: "" }].slice(0, 8);
  return (
    <AdminForm action={saveSettings} className="grid max-w-[42rem] gap-7">
      <TextField name="name" label="Name" defaultValue={site.name} />
      <TextField name="role" label="Job title" defaultValue={site.role} />
      <TextField name="location" label="Location" defaultValue={site.location ?? ""} hint="Shown at the bottom of every page." />
      <TextArea
        name="bio"
        label="Bio"
        rows={6}
        defaultValue={site.bio}
        hint="Plain facts, written about you by name. Shown on the About page, and used by search and AI assistants."
      />
      <TextField
        name="availability"
        label="Open to"
        defaultValue={site.availability ?? ""}
        placeholder="Open to working student jobs in Germany"
        hint="One sentence beside the contact form. AI assistants read it too. Leave it empty to say nothing."
      />
      <CvField url={site.cvUrl} />
      <fieldset className="grid gap-3">
        <legend className="mb-2 font-medium">Profiles</legend>
        {rows.map((s, i) => (
          <div key={i} className="grid gap-3 sm:grid-cols-[10rem_1fr]">
            <Input
              name="socialLabel"
              aria-label={`Profile ${i + 1} name`}
              defaultValue={s.label}
              placeholder="GitHub"
              className="h-11 text-base md:text-base"
            />
            <Input
              name="socialUrl"
              aria-label={`Profile ${i + 1} address`}
              type="url"
              defaultValue={s.url}
              placeholder="https://"
              className="h-11 text-base md:text-base"
            />
          </div>
        ))}
        <SocialsError />
      </fieldset>
      <GermanSection filled={Boolean(german)} hint="Anything left empty is shown in English.">
        <TextField name="german.role" label="Job title in German" lang="de" defaultValue={german?.role} />
        <TextField name="german.location" label="Location in German" lang="de" defaultValue={german?.location} />
        <TextField name="german.availability" label="Open to, in German" lang="de" defaultValue={german?.availability} />
        <TextArea name="german.bio" label="Bio in German" lang="de" rows={6} defaultValue={german?.bio} />
      </GermanSection>
      <div className="flex flex-wrap items-center gap-5">
        <SubmitButton data-save="">Save</SubmitButton>
        <FormStatus />
      </div>
    </AdminForm>
  );
}
