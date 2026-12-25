"use client";

import { ImageUp } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { LibraryImage } from "@/features/admin/actions";
import { cn } from "@/lib/utils";
import { ImageSearch } from "./image-search";
import { sendImage } from "./upload";

type UploadProps = { onDone?: (image: LibraryImage) => void; multiple?: boolean; replaces?: string };

export function UploadButton({ onDone, multiple, replaces }: UploadProps) {
  const id = useId();
  const [status, setStatus] = useState("");
  async function upload(files: File[]) {
    const problems: string[] = [];
    for (const [i, file] of files.entries()) {
      setStatus(`Uploading ${i + 1} of ${files.length}…`);
      const result = await sendImage(file, replaces);
      if ("image" in result) onDone?.(result.image);
      else problems.push(result.error);
    }
    setStatus(problems.join(" ") || (!files.length ? "" : replaces ? "Replaced." : "Uploaded."));
  }
  return (
    <div className="flex flex-wrap items-center gap-4">
      <label
        htmlFor={id}
        className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-md bg-primary px-5 text-primary-foreground has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-ring"
      >
        <ImageUp className="size-5" aria-hidden="true" />
        {replaces ? "Choose the new file" : multiple ? "Upload images" : "Upload an image"}
        <input
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          multiple={multiple}
          className="sr-only"
          onChange={(event) => {
            const input = event.currentTarget;
            void upload([...(input.files ?? [])]).finally(() => (input.value = ""));
          }}
        />
      </label>
      <p role="status">{status}</p>
    </div>
  );
}

const thumb = (image: LibraryImage) => image.still ?? image.url;

export function ImageGrid({
  images,
  selected,
  onPick,
}: {
  images: LibraryImage[];
  selected?: string;
  onPick: (image: LibraryImage) => void;
}) {
  if (!images.length) return <p className="text-muted-foreground">Nothing uploaded yet.</p>;
  return (
    <ImageSearch images={images}>
      {(found) => (
        <ul className="grid max-h-80 grid-cols-2 gap-3 overflow-y-auto p-1 sm:grid-cols-4 lg:grid-cols-6">
          {found.map((image) => (
            <li key={image.id}>
              <button
                type="button"
                aria-pressed={selected === image.id}
                aria-label={image.alt || image.filename}
                onClick={() => onPick(image)}
                className={cn(
                  "block w-full rounded-md border-2 border-transparent bg-card p-1",
                  selected === image.id && "border-accent-ink",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumb(image)} alt="" loading="lazy" className="aspect-[4/3] w-full object-contain" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </ImageSearch>
  );
}

export function CoverField({ library, defaultValue }: { library: LibraryImage[]; defaultValue: string | null }) {
  const [added, setAdded] = useState<LibraryImage[]>([]);
  const [id, setId] = useState(defaultValue ?? "");
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const images = [...added.filter((a) => !library.some((l) => l.id === a.id)), ...library];
  const cover = images.find((image) => image.id === id);
  const pick = (next: string) => {
    setId(next);
    setOpen(false);
    input.current?.dispatchEvent(new Event("input", { bubbles: true }));
  };
  return (
    <fieldset className="grid gap-3">
      <legend className="mb-2 font-medium">Cover image</legend>
      <input ref={input} type="hidden" name="coverId" value={id} />
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumb(cover)} alt={cover.alt} className="max-h-56 w-auto max-w-full rounded-md" />
      )}
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" className="h-11 px-4 text-base" aria-expanded={open} onClick={() => setOpen(!open)}>
          {cover ? "Change cover" : "Choose a cover"}
        </Button>
        {cover && (
          <Button variant="ghost" className="h-11 px-4 text-base" onClick={() => pick("")}>
            Remove cover
          </Button>
        )}
      </div>
      {open && (
        <div className="grid gap-4 rounded-md border p-4">
          <UploadButton
            onDone={(image) => {
              setAdded((all) => [image, ...all]);
              pick(image.id);
            }}
          />
          <ImageGrid images={images} selected={id} onPick={(image) => pick(image.id)} />
        </div>
      )}
    </fieldset>
  );
}
