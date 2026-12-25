"use client";

import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import type { LibraryImage } from "@/features/admin/actions";

/** Shows its children the images whose name or description contains every typed word. Hidden while the library is small. */
export function ImageSearch<T extends LibraryImage>({ images, children }: { images: T[]; children: (found: T[]) => React.ReactNode }) {
  const id = useId();
  const [text, setText] = useState("");
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const found = images.filter((image) => words.every((word) => `${image.filename} ${image.alt}`.toLowerCase().includes(word)));
  return (
    <>
      {images.length > 8 && (
        <div className="grid max-w-sm gap-2">
          <label htmlFor={id}>Search images</label>
          <Input
            id={id}
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            // Inside a post form, Enter would save the post
            onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
            className="h-11 text-base md:text-base"
          />
        </div>
      )}
      {words.length > 0 && found.length === 0 ? <p className="text-muted-foreground">No image matches that.</p> : children(found)}
    </>
  );
}
