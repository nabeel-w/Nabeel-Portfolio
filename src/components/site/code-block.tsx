"use client";

import { type ComponentProps, useRef } from "react";
import { useUi } from "@/i18n/provider";
import { CopyButton } from "./copy-button";

/** The colours are already in the HTML from the server. Only the copy button needs JavaScript. */
export function CodeBlock({ children }: ComponentProps<"pre">) {
  const pre = useRef<HTMLPreElement>(null);
  return (
    <div className="code relative">
      <pre ref={pre} tabIndex={0}>
        {children}
      </pre>
      <CopyButton
        read={() => pre.current?.textContent ?? ""}
        className="absolute top-0 right-0 min-h-11 bg-card px-4 text-base text-foreground underline-offset-4 hover:underline"
      >
        {useUi().copy.idle}
      </CopyButton>
    </div>
  );
}
