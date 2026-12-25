import GithubSlugger from "github-slugger";
import { fromMarkdown } from "mdast-util-from-markdown";
import { toString } from "mdast-util-to-string";

export type Heading = { id: string; text: string };

/** The main headings of a post, with the same ids that rehype-slug gives them on the page. */
export function mainHeadings(markdown: string): Heading[] {
  const slugger = new GithubSlugger();
  return fromMarkdown(markdown)
    .children.filter((node) => node.type === "heading")
    .map((node) => {
      const text = toString(node);
      // Every level takes part, because repeated headings are numbered across all of them
      return { depth: node.depth, text, id: slugger.slug(text) };
    })
    .filter((heading) => heading.depth === 2)
    .map(({ id, text }) => ({ id, text }));
}
