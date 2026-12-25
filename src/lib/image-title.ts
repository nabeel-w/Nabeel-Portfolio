/** Markdown keeps a picture's size and caption in its title: `![alt](src "1200x534 Caption")`. The size stops the page jumping. */
export function parseImageTitle(title: string | null | undefined) {
  const match = /^(\d+)x(\d+)(?:\s+(.*))?$/.exec(title ?? "");
  return { width: Number(match?.[1] ?? 1200), height: Number(match?.[2] ?? 675), caption: match?.[3] ?? (match ? "" : (title ?? "")) };
}

export const formatImageTitle = (width: number, height: number, caption = "") =>
  `${width}x${height} ${caption.replace(/\s+/g, " ")}`.trim();
