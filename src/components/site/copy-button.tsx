"use client";

import { type ReactNode, useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Copies what `read` returns and says so for two seconds. */
export function CopyButton({ read, className, children }: { read: () => string; className?: string; children: ReactNode }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = () =>
    navigator.clipboard.writeText(read()).then(
      () => setState("copied"),
      () => setState("failed"),
    );

  return (
    <button type="button" onClick={copy} className={cn("cursor-pointer", className)}>
      <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy" : children}</span>
    </button>
  );
}
