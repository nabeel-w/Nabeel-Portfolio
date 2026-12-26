"use client";

import { FileUp } from "lucide-react";
import { useState } from "react";
import { FileButton } from "@/components/admin/file-button";
import { TextField } from "@/components/admin/form";
import { Button } from "@/components/ui/button";
import { removeCv, uploadCv } from "@/features/admin/actions";
import { cvFormat } from "@/lib/cv";

/** An uploaded file or a link to one somewhere else. The upload is on the site at once, the link after saving. */
export function CvField({ url }: { url: string | null }) {
  const [status, setStatus] = useState("");
  const format = cvFormat(url);
  async function send([file]: File[]) {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) return setStatus("That file is over 4 MB. Export a smaller one.");
    setStatus("Uploading…");
    const form = new FormData();
    form.set("file", file);
    const result = await uploadCv(form).catch(() => ({ error: "The upload didn't go through. Check your connection and try again." }));
    setStatus("error" in result ? result.error : "Your CV is on the About page.");
  }
  return (
    <fieldset className="grid gap-4">
      <legend className="mb-2 font-medium">CV</legend>
      <p className="text-[0.9375rem] leading-snug text-muted-foreground">
        Adds a link to the About page. Anyone can open it, so leave out your phone number and home address.
      </p>
      {format && (
        <div className="flex flex-wrap items-center gap-4">
          <a href={url!} target="_blank" className="text-link">
            Open the current {format} file
          </a>
          <Button
            type="button"
            variant="outline"
            className="h-11 px-4 text-base"
            onClick={() =>
              void removeCv().then(
                () => setStatus("Removed."),
                () => setStatus("That didn't work. Try again in a moment."),
              )
            }
          >
            Remove it
          </Button>
        </div>
      )}
      <FileButton
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        icon={FileUp}
        status={status}
        onFiles={send}
      >
        {format ? "Replace it" : "Upload a PDF or Word file"}
      </FileButton>
      {!format && <TextField name="cvUrl" label="Or link to one" type="url" placeholder="https://" defaultValue={url ?? ""} />}
    </fieldset>
  );
}
