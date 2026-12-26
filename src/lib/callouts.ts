import type { Element, Root, RootContent } from "hast";

export const CALLOUTS = ["NOTE", "TIP", "WARNING"] as const;
type Kind = (typeof CALLOUTS)[number];
const marker = new RegExp(`^\\s*\\[!(${CALLOUTS.join("|")})\\]\\s*`);

/** Quotes that start with [!NOTE], [!TIP] or [!WARNING] become boxes with that title, as they do on GitHub. */
export function rehypeCallouts({ titles }: { titles: Record<Kind, string> }) {
  const turn = (node: Root | RootContent) => {
    if (!("children" in node)) return;
    node.children.forEach(turn);
    if (node.type !== "element" || node.tagName !== "blockquote") return;
    const first = node.children.find((child): child is Element => child.type === "element");
    const text = first?.tagName === "p" ? first.children[0] : undefined;
    const kind = text?.type === "text" ? (marker.exec(text.value)?.[1] as Kind | undefined) : undefined;
    if (!kind || text?.type !== "text") return;
    text.value = text.value.replace(marker, "");
    node.tagName = "div";
    node.properties = { role: "note", className: ["callout"], "data-kind": kind.toLowerCase() };
    node.children.unshift({
      type: "element",
      tagName: "p",
      properties: { className: ["callout-title"] },
      children: [{ type: "text", value: titles[kind] }],
    });
  };
  return turn;
}
