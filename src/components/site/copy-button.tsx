"use client";

import { type ReactNode, useEffect, useState } from "react";
import { useUi } from "@/i18n/provider";
import { cn } from "@/lib/utils";

/** Copies what `read` returns and says so for two seconds. */
export function CopyButton({ read, className, children }: { read: () => string; className?: string; children: ReactNode }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);

  const { copy } = useUi();
  const write = () =>
    navigator.clipboard.writeText(read()).then(
      () => setState("copied"),
      () => setState("failed"),
    );

  return (
    <button type="button" onClick={write} className={cn("cursor-pointer", className)}>
      <span aria-live="polite">{state === "copied" ? copy.done : state === "failed" ? copy.failed : children}</span>
    </button>
  );
}
