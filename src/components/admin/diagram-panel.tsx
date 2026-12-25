"use client";

import { type Editor, useEditorState } from "@tiptap/react";
import { useEffect, useState } from "react";
import { draw, explain } from "@/lib/diagram";

/** A small, working example to change. The first line after the kind names the diagram for people who can't see it. */
export const starter = `flowchart LR
  accTitle: What this diagram shows
  A[Start] --> B{Good?}
  B -->|yes| C[Ship it]
  B -->|no| A`;

/** Draws the diagram the cursor is in, a moment after each change. */
export function DiagramPanel({ editor }: { editor: Editor }) {
  const code = useEditorState({
    editor,
    selector: ({ editor: e }) => (e.isActive("codeBlock", { language: "mermaid" }) ? e.state.selection.$from.parent.textContent : null),
  });
  return code === null ? null : <DiagramPreview code={code} />;
}

export function DiagramPreview({ code }: { code: string }) {
  const [svg, setSvg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const drawing = await draw(code, "diagram-preview");
        if (!current) return;
        setSvg(drawing.svg);
        setError("");
      } catch (problem) {
        // The last good drawing stays, so typing doesn't make it flicker
        if (current) setError(explain(problem));
      }
    }, 300);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [code]);

  return (
    <div className="grid gap-3 border-t px-3 py-4">
      <p role="status" className={error ? "text-destructive" : "text-muted-foreground"}>
        {error || "This is how the diagram will look."}
      </p>
      <div className="diagram max-h-72 overflow-auto" dangerouslySetInnerHTML={{ __html: svg }} />
      <p className="text-[0.9375rem] text-muted-foreground">
        Other kinds start with sequenceDiagram, stateDiagram-v2, erDiagram, classDiagram, timeline, gantt, pie or mindmap.{" "}
        <a className="text-link" href="https://mermaid.js.org/intro/" target="_blank" rel="noopener">
          How to write them
        </a>
      </p>
    </div>
  );
}
