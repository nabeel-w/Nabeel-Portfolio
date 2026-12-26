"use client";

import { AdminForm, FormStatus, SelectField, SubmitButton, TextArea, TextField } from "@/components/admin/form";
import { GermanSection } from "@/components/admin/german-section";
import { CoverField } from "@/components/admin/image-picker";
import { RichText } from "@/components/admin/rich-text";
import { SharePreview } from "@/components/admin/share-preview";
import { type LibraryImage, saveProject } from "@/features/admin/actions";
import type { ProjectGerman } from "@/features/content/german";
import { slugify } from "@/lib/slug";

type Project = {
  id: string;
  version: string;
  live: boolean;
  coverId: string | null;
  order: number;
  german: ProjectGerman | null;
} & Record<
  "title" | "slug" | "tagline" | "summary" | "body" | "role" | "stage" | "startedAt" | "endedAt" | "repoUrl" | "liveUrl" | "technologies",
  string
>;

export function ProjectForm({ project, nextOrder, library }: { project: Project | null; nextOrder: number; library: LibraryImage[] }) {
  return (
    <AdminForm action={saveProject} version={project?.version} className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_20rem]">
      {project && <input type="hidden" name="id" value={project.id} />}
      <div className="grid content-start gap-7">
        <TextField name="title" label="Name" defaultValue={project?.title} autoFocus={!project} />
        <TextField
          name="tagline"
          label="One line about it"
          defaultValue={project?.tagline}
          hint="Shown on the picture when the page is shared."
        />
        <TextArea
          name="summary"
          label="Summary"
          rows={2}
          defaultValue={project?.summary}
          hint="One or two sentences. Shown on the home page and in search results."
        />
        <RichText name="body" label="Case study" defaultValue={project?.body ?? ""} library={library} />
        <GermanSection
          filled={Boolean(project?.german)}
          hint="The German site shows this once it has a name, a summary and a case study. Until then it links to the English page."
        >
          <TextField name="german.title" label="Name in German" lang="de" defaultValue={project?.german?.title} />
          <TextField name="german.tagline" label="One line about it in German" lang="de" defaultValue={project?.german?.tagline} />
          <TextArea name="german.summary" label="Summary in German" lang="de" rows={2} defaultValue={project?.german?.summary} />
          <TextField name="german.role" label="Your part in German" lang="de" defaultValue={project?.german?.role} />
          <RichText name="german.body" label="Case study in German" defaultValue={project?.german?.body ?? ""} library={library} />
        </GermanSection>
        <SharePreview
          german="german.title"
          read={(field, locale) => ({
            title: field(locale === "de" ? "german.title" : "title"),
            text: field(locale === "de" ? "german.summary" : "summary"),
            note: field(locale === "de" ? "german.tagline" : "tagline"),
            path: `/work/${slugify(field("slug") || field("title"))}`,
          })}
        />
      </div>
      <div className="grid content-start gap-7">
        <div className="sticky top-0 z-20 grid gap-3 border-b bg-background py-4 xl:static xl:pt-0">
          <div className="flex flex-wrap gap-3">
            {project?.live ? (
              <SubmitButton name="intent" value="save" data-save="">
                Save changes
              </SubmitButton>
            ) : (
              <>
                <SubmitButton name="intent" value="publish">
                  Publish
                </SubmitButton>
                <SubmitButton name="intent" value="save" variant="outline" data-save="">
                  Save draft
                </SubmitButton>
              </>
            )}
          </div>
          <FormStatus />
          {project && (
            <p>
              <a className="text-link" href={`/preview/project/${project.id}`} target="_blank">
                Preview what is saved
              </a>
              {project.german && (
                <>
                  {" "}
                  or{" "}
                  <a className="text-link" href={`/preview/project/${project.id}?language=de`} target="_blank">
                    the German version
                  </a>
                </>
              )}
            </p>
          )}
        </div>
        <TextField name="repoUrl" label="Code" type="url" defaultValue={project?.repoUrl} placeholder="https://github.com/" />
        <TextField name="liveUrl" label="Live site" type="url" defaultValue={project?.liveUrl} placeholder="https://" />
        <TextField name="technologies" label="Built with" defaultValue={project?.technologies} hint="Separate with commas." />
        <TextField name="role" label="Your part" defaultValue={project?.role} placeholder="Creator and maintainer" />
        <SelectField
          name="stage"
          label="Stage"
          defaultValue={project?.stage ?? "BUILDING"}
          options={[
            ["BUILDING", "Being built"],
            ["LIVE", "Live"],
            ["SHIPPED", "Finished"],
            ["RETIRED", "Retired"],
          ]}
        />
        <div className="grid grid-cols-2 gap-4">
          <TextField name="startedAt" label="Started" type="date" defaultValue={project?.startedAt} />
          <TextField name="endedAt" label="Ended" type="date" defaultValue={project?.endedAt} />
        </div>
        <TextField
          name="order"
          label="Position"
          type="number"
          min={0}
          defaultValue={project?.order ?? nextOrder}
          hint="The lowest number comes first."
        />
        <TextField
          name="slug"
          label="Address"
          defaultValue={project?.slug}
          hint="Leave empty to make it from the name. Old links keep working if you change it."
        />
        <CoverField library={library} defaultValue={project?.coverId ?? null} />
        {project?.live && (
          <SubmitButton name="intent" value="unpublish" variant="ghost" className="justify-self-start">
            Take it off the site
          </SubmitButton>
        )}
      </div>
    </AdminForm>
  );
}
