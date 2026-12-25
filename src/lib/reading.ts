/** Whole minutes at 220 words a minute, never less than one. */
export function readingMinutes(markdown: string): number {
  const text = markdown.replace(/^```mermaid$[^]*?^```$/gm, "").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1");
  return Math.max(1, Math.round((text.match(/[\p{L}\p{N}'’.-]+/gu) ?? []).length / 220));
}
