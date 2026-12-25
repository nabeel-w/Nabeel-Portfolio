"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminForm, FormStatus, SubmitButton, TextField } from "@/components/admin/form";
import { UploadButton } from "@/components/admin/image-picker";
import { ImageSearch } from "@/components/admin/image-search";
import { deleteImage, type LibraryImage, saveImageAlt } from "@/features/admin/actions";
import type { ImageUse } from "@/features/admin/library";

type Listed = LibraryImage & { uses: ImageUse[] };

function Uses({ uses }: { uses: ImageUse[] }) {
  if (!uses.length) return <p className="text-[0.9375rem]">Not used anywhere</p>;
  return (
    <p className="text-[0.9375rem]">
      Used in{" "}
      {uses.map((use, i) => (
        <span key={use.href}>
          {i > 0 && ", "}
          <Link href={use.href} className="underline underline-offset-4">
            {use.title}
          </Link>
        </span>
      ))}
    </p>
  );
}

export function Library({ images }: { images: Listed[] }) {
  const [onlyUnused, setOnlyUnused] = useState(false);
  const unused = images.filter((image) => !image.uses.length);
  // Deleting the last unused one would otherwise leave an empty list behind
  const filtered = onlyUnused && unused.length > 0;
  return (
    <>
      <UploadButton multiple />
      {images.length === 0 && <p className="mt-10 text-muted-foreground">Nothing uploaded yet.</p>}
      {unused.length > 0 && unused.length < images.length && (
        <label className="mt-8 flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            checked={onlyUnused}
            onChange={(event) => setOnlyUnused(event.target.checked)}
            className="size-5 accent-accent-ink"
          />
          Only show the {unused.length} not used anywhere
        </label>
      )}
      <div className="mt-10">
        <ImageSearch images={filtered ? unused : images}>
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
                  <Uses uses={image.uses} />
                  <AdminForm key={image.url} action={saveImageAlt} className="grid gap-3">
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
                  <details>
                    <summary className="flex min-h-11 cursor-pointer items-center text-muted-foreground">Replace</summary>
                    <p className="mb-3 text-[0.9375rem]">
                      The new file takes its place everywhere, right away. The old one is deleted. Check that the description still fits.
                    </p>
                    <UploadButton replaces={image.id} />
                  </details>
                  {image.uses.length === 0 && (
                    <AdminForm action={deleteImage} className="grid">
                      <input type="hidden" name="id" value={image.id} />
                      <details>
                        <summary className="flex min-h-11 cursor-pointer items-center text-muted-foreground">Delete</summary>
                        <SubmitButton variant="destructive">Delete for good</SubmitButton>
                      </details>
                      <FormStatus />
                    </AdminForm>
                  )}
                </li>
              ))}
            </ul>
          )}
        </ImageSearch>
      </div>
    </>
  );
}
