"use client";

import { LinkIcon } from "lucide-react";
import { useState } from "react";
import { AdminForm, FormStatus, SubmitButton, TextArea, TextField, useAdminForm } from "@/components/admin/form";
import { SharePreview } from "@/components/admin/share-preview";
import { BrandIcon, brandOf } from "@/components/brand/brand-icon";
import { Input } from "@/components/ui/input";
import { saveSettings } from "@/features/admin/actions";
import { GermanSection } from "@/components/admin/german-section";
import type { SiteGerman } from "@/features/content/german";
import type { Site } from "@/features/content/queries";
import type { Locale } from "@/i18n/locale";
import { CvField } from "./cv-field";

function SocialsError() {
  const error = useAdminForm().state?.errors?.socials;
  return error ? <p className="text-destructive">{error}</p> : null;
}

function ProfileRow({ number, label, url }: { number: number; label: string; url: string }) {
  const [address, setAddress] = useState(url);
  const brand = brandOf(address);
  return (
    <div className="grid grid-cols-[2.75rem_1fr] gap-3 sm:grid-cols-[2.75rem_10rem_1fr]">
      <span aria-hidden="true" className="row-span-2 grid size-11 place-items-center rounded-md bg-muted sm:row-span-1">
        {brand ? <BrandIcon brand={brand} className="size-5" /> : <LinkIcon className="size-5 text-muted-foreground" />}
      </span>
      <Input
        name="socialLabel"
        aria-label={`Profile ${number} name`}
        defaultValue={label}
        placeholder="GitHub"
        className="h-11 text-base md:text-base"
      />
      <Input
        name="socialUrl"
        aria-label={`Profile ${number} address`}
        type="url"
        value={address}
        onChange={(event) => setAddress(event.target.value)}
        placeholder="https://"
        className="h-11 text-base md:text-base"
      />
    </div>
  );
}

/** What the home page says when it is shared. Only the job title comes from this form. */
export type HomeCard = Record<Locale, { headline: string; title: string; text: string }>;

export function SettingsForm({ site, german, home }: { site: Site; german: SiteGerman | null; home: HomeCard }) {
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
          <ProfileRow key={i} number={i + 1} label={s.label} url={s.url} />
        ))}
        <SocialsError />
      </fieldset>
      <GermanSection filled={Boolean(german)} hint="Anything left empty is shown in English.">
        <TextField name="german.role" label="Job title in German" lang="de" defaultValue={german?.role} />
        <TextField name="german.location" label="Location in German" lang="de" defaultValue={german?.location} />
        <TextField name="german.availability" label="Open to, in German" lang="de" defaultValue={german?.availability} />
        <TextArea name="german.bio" label="Bio in German" lang="de" rows={6} defaultValue={german?.bio} />
      </GermanSection>
      <SharePreview
        german="german.role"
        read={(field, locale) => ({
          title: home[locale].title,
          headline: home[locale].headline,
          searchTitle: home[locale].title,
          text: home[locale].text,
          note: (locale === "de" && field("german.role")) || field("role"),
          path: "/",
        })}
      />
      <div className="flex flex-wrap items-center gap-5">
        <SubmitButton data-save="">Save</SubmitButton>
        <FormStatus />
      </div>
    </AdminForm>
  );
}
