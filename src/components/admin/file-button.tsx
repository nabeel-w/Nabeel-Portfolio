"use client";

import type { LucideIcon } from "lucide-react";
import { type ReactNode, useId } from "react";

type Props = {
  accept: string;
  multiple?: boolean;
  icon: LucideIcon;
  status: string;
  onFiles: (files: File[]) => Promise<void>;
  children: ReactNode;
};

/** A file input that looks like a button, with room beside it to say how it went. */
export function FileButton({ accept, multiple, icon: Icon, status, onFiles, children }: Props) {
  const id = useId();
  return (
    <div className="flex flex-wrap items-center gap-4">
      <label
        htmlFor={id}
        className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-md bg-primary px-5 text-primary-foreground has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-ring"
      >
        <Icon className="size-5" aria-hidden="true" />
        {children}
        <input
          id={id}
          type="file"
          accept={accept}
          multiple={multiple}
          className="sr-only"
          onChange={(event) => {
            const input = event.currentTarget;
            void onFiles([...(input.files ?? [])]).finally(() => (input.value = ""));
          }}
        />
      </label>
      <p role="status">{status}</p>
    </div>
  );
}
