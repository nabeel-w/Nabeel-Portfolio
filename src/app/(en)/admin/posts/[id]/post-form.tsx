"use client";

import { AdminForm, DateTimeField, FormStatus, SelectField, SubmitButton, TextArea, TextField } from "@/components/admin/form";
import { GermanSection } from "@/components/admin/german-section";
import { CoverField } from "@/components/admin/image-picker";
import { RichText } from "@/components/admin/rich-text";
import { type LibraryImage, savePost } from "@/features/admin/actions";
import type { PostGerman } from "@/features/content/german";

type Post = {
  id: string;
  version: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  coverId: string | null;
  projectId: string;
  publishedAt: string;
  live: boolean;
  german: PostGerman | null;
};

export function PostForm({ post, projects, library }: { post: Post | null; projects: [string, string][]; library: LibraryImage[] }) {
  return (
    <AdminForm action={savePost} version={post?.version} className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_20rem]">
      {post && <input type="hidden" name="id" value={post.id} />}
      <div className="grid content-start gap-7">
        <TextField name="title" label="Title" defaultValue={post?.title} autoFocus={!post} />
        <TextArea
          name="excerpt"
          label="Summary"
          rows={2}
          defaultValue={post?.excerpt}
          hint="One or two sentences. Shown in lists, search results and shared links."
        />
        <RichText name="body" label="Post" defaultValue={post?.body ?? ""} library={library} />
        <GermanSection
          filled={Boolean(post?.german)}
          hint="Leave all three empty and the German site links to the English post. All of it goes live when you publish."
        >
          <TextField name="german.title" label="Title in German" lang="de" defaultValue={post?.german?.title} />
          <TextArea name="german.excerpt" label="Summary in German" lang="de" rows={2} defaultValue={post?.german?.excerpt} />
          <RichText name="german.body" label="Post in German" defaultValue={post?.german?.body ?? ""} library={library} />
        </GermanSection>
      </div>
      <div className="grid content-start gap-7">
        <div className="sticky top-0 z-20 grid gap-3 border-b bg-background py-4 xl:static xl:pt-0">
          <div className="flex flex-wrap gap-3">
            <SubmitButton name="intent" value="publish">
              {post?.live ? "Publish changes" : "Publish"}
            </SubmitButton>
            <SubmitButton name="intent" value="save" variant="outline" data-save="">
              Save draft
            </SubmitButton>
          </div>
          <FormStatus />
          {post && (
            <p>
              <a className="text-link" href={`/preview/post/${post.id}`} target="_blank">
                Preview the saved draft
              </a>
              {post.german && (
                <>
                  {" "}
                  or{" "}
                  <a className="text-link" href={`/preview/post/${post.id}?language=de`} target="_blank">
                    the German one
                  </a>
                </>
              )}
            </p>
          )}
        </div>
        <DateTimeField
          name="publishedAt"
          label="Publish date"
          defaultValue={post?.publishedAt}
          hint="Empty means now. A later date holds the post back until then, give or take an hour."
        />
        <SelectField name="projectId" label="About a project" defaultValue={post?.projectId} options={[["", "None"], ...projects]} />
        <TextField
          name="slug"
          label="Address"
          defaultValue={post?.slug}
          hint="The end of the link. Leave empty to make it from the title. Old links keep working if you change it."
        />
        <CoverField library={library} defaultValue={post?.coverId ?? null} />
        {post?.live && (
          <div>
            <p className="mb-3 text-[0.9375rem] text-muted-foreground">
              Title, summary and address change on the site as soon as you save. The text waits until you publish.
            </p>
            <SubmitButton name="intent" value="unpublish" variant="ghost">
              Take it off the site
            </SubmitButton>
          </div>
        )}
      </div>
    </AdminForm>
  );
}
