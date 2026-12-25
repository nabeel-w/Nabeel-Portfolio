import { fromMarkdown } from "mdast-util-from-markdown";
// Letter widths of our typewriter font, so boxes fit their text without a browser to measure it. To renew it:
// pnpm exec mermaid font-table src/app/fonts/courier-prime-latin-400.woff2 --bold src/app/fonts/courier-prime-latin-700.woff2 --family "Courier Prime"
import courier from "./diagram-font.json";

/** Branches of mind maps and steps of timelines. Mermaid calculates with these, so they can't be CSS variables. */
const tints = ["#b9d3c0", "#ecd0b4", "#dde4d8"];
const branches = Object.fromEntries(
  Array.from({ length: 12 }, (_, i) => [
    [`cScale${i}`, tints[i % tints.length]],
    [`cScaleInv${i}`, "#0b6b34"],
    [`cScaleLabel${i}`, "#0a120d"],
  ]).flat(),
);

export type Drawing = { svg: string; width: number };

/**
 * Turns Mermaid text into an SVG, on the server or in the browser. Colours come from the CSS (.diagram).
 * `width` asks for a drawing that fits: sideways charts are stacked when they have to be. Throws on a mistake in the text.
 */
export async function draw(code: string, id: string, width?: number): Promise<Drawing> {
  // Loaded only where there is a diagram
  const { default: mermaid } = await import("mermaid");
  return mermaid.render(id, code, {
    availableWidth: width,
    config: {
      theme: "base",
      themeVariables: { ...branches, git0: "#ecd0b4", gitBranchLabel0: "#0a120d" },
      securityLevel: "strict",
      fontFamily: "Courier Prime",
      fontSize: 16,
      gantt: { fontSize: 14, sectionFontSize: 14, barHeight: 26, barGap: 6 },
      deterministic: true,
      fontTables: [courier as never],
    },
  });
}

/** What is wrong, in one line. */
export function explain(error: unknown): string {
  const { line, shortMessage } = error as { line?: number; shortMessage?: string };
  return shortMessage ? `Line ${line ?? 1}: ${shortMessage}` : "This diagram can't be drawn.";
}

type Node = { type: string; lang?: string | null; value?: string; children?: Node[] };
const diagrams = (node: Node): string[] =>
  node.type === "code" && node.lang === "mermaid" ? [node.value ?? ""] : (node.children ?? []).flatMap(diagrams);

/** The first mistake in any diagram of a Markdown text, or null when all of them can be drawn. */
export async function brokenDiagram(markdown: string): Promise<string | null> {
  for (const [i, code] of diagrams(fromMarkdown(markdown) as Node).entries())
    try {
      await draw(code, "check");
    } catch (error) {
      return `Diagram ${i + 1}, ${explain(error).replace(/^Line/, "line")}`;
    }
  return null;
}
