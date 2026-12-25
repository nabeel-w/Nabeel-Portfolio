import { fromMarkdown } from "mdast-util-from-markdown";

type Node = { type: string; alt?: string | null; children?: Node[] };

/** How many pictures in a Markdown text have no description. Code samples don't count. */
export function picturesWithoutAlt(markdown: string): number {
  const count = (node: Node): number =>
    (node.type === "image" && !node.alt?.trim() ? 1 : 0) + (node.children ?? []).reduce((sum, child) => sum + count(child), 0);
  return count(fromMarkdown(markdown) as Node);
}
