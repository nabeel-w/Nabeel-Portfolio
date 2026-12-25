"use client";

import type { ReactNode } from "react";
import { useAdminForm } from "./form";

/** The German half of a form. Folded away while it is empty, and opened when something in it needs attention. */
export function GermanSection({ filled, hint, children }: { filled: boolean; hint: string; children: ReactNode }) {
  const wrong = Object.keys(useAdminForm().state?.errors ?? {}).some((name) => name.startsWith("german."));
  return (
    <details open={filled || wrong} className="border-t pt-5">
      <summary className="min-h-11 cursor-pointer py-2 text-xl">German version</summary>
      <p className="mb-6 text-muted-foreground">{hint}</p>
      <div className="grid gap-7">{children}</div>
    </details>
  );
}
