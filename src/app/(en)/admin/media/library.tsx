"use client";

import { AdminForm, FormStatus, SubmitButton, TextField } from "@/components/admin/form";
import { UploadButton } from "@/components/admin/image-picker";
import { ImageSearch } from "@/components/admin/image-search";
import { deleteImage, type LibraryImage, saveImageAlt } from "@/features/admin/actions";

export function Library({ images }: { images: LibraryImage[] }) {
  return (
    <>
      <UploadButton multiple />
      {images.length === 0 && <p className="mt-10 text-muted-foreground">Nothing uploaded yet.</p>}
      <div className="mt-10">
        <ImageSearch images={images}>
          {(found) => (
            <ul className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 2xl:grid-cols-3">
              {found.map((image) => (
                <li key={image.id} className="grid content-start gap-3">
                  <a href={image.url} target="_blank" aria-label={`Open ${image.filename}`} className="block rounded-md bg-card p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={image.still ?? image.url} alt={image.alt} loading="lazy" className="aspect-[3/2] w-full object-contain" />
                  </a>
                  <p className="text-[0.9375rem] break-all text-muted-foreground">
                    {image.filename}, {image.width} by {image.height}
                    {image.still && ", moving"}
                  </p>
                  <AdminForm action={saveImageAlt} className="grid gap-3">
                    <input type="hidden" name="id" value={image.id} />
                    <TextField
                      name="alt"
                      label="Description"
                      defaultValue={image.alt}
                      hint={image.alt ? undefined : "Say what it shows, for people who can't see it."}
                    />
                    <TextField name="altGerman" label="Description in German" lang="de" defaultValue={image.altGerman} />
                    <div className="flex flex-wrap items-center gap-4">
                      <SubmitButton variant="outline" data-save="">
                        Save description
                      </SubmitButton>
                      <FormStatus />
                    </div>
                  </AdminForm>
                  <AdminForm action={deleteImage} className="grid">
                    <input type="hidden" name="id" value={image.id} />
                    <details>
                      <summary className="flex min-h-11 cursor-pointer items-center text-muted-foreground">Delete</summary>
                      <SubmitButton variant="destructive">Delete for good</SubmitButton>
                    </details>
                    <FormStatus />
                  </AdminForm>
                </li>
              ))}
            </ul>
          )}
        </ImageSearch>
      </div>
    </>
  );
}
