import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Editor } from "@tiptap/react";
import { describe, expect, it, vi } from "vitest";
import { projects } from "@/content/fallback";
import { Markdown } from "@/components/site/markdown";
import { posts } from "@/content/posts";
import { formatImageTitle, parseImageTitle } from "@/lib/image-title";
import { safeNext } from "@/lib/safe-next";
import { slugify } from "@/lib/slug";
import { DiagramPreview, starter } from "./diagram-panel";
import { editorExtensions } from "./editor-extensions";
import { cleanLink, ImageFields } from "./rich-text";

vi.mock("@/features/admin/actions", () => ({}));

const open = (content: string, contentType: "markdown" | "html" = "markdown") =>
  new Editor({ element: null, extensions: editorExtensions, content, contentType });

describe("rich text editor", () => {
  it.each([...posts, ...projects].map((p) => [p.slug, p.body]))("opens and saves %s without changing it", (_slug, body) => {
    expect(open(body).getMarkdown().trim()).toBe(body.trim());
  });

  it("keeps diagrams, and shows them or what is wrong with them", async () => {
    const text = `Before\n\n\`\`\`mermaid\n${starter}\n\`\`\`\n\nAfter`;
    expect(open(text).getMarkdown().trim()).toBe(text);
    const { container, rerender } = render(<DiagramPreview code={starter} />);
    await vi.waitFor(() => expect(container.querySelector(".diagram svg")).toHaveTextContent("Ship it"));
    rerender(<DiagramPreview code="flowchart TD\n  A--" />);
    expect(await screen.findByText(/^Line \d: /)).toHaveClass("text-destructive");
    expect(container.querySelector(".diagram svg")).toHaveTextContent("Ship it");
  });

  it("keeps note boxes", () => {
    const text = "> [!WARNING] Back up first.\n>\n> Then go on.";
    const saved = open(text).getMarkdown().trim();
    const { container } = render(<Markdown>{saved}</Markdown>);
    expect(container.querySelector('.callout[data-kind="warning"]')).toHaveTextContent("Careful Back up first. Then go on.");
    expect(open(saved).getMarkdown().trim()).toBe(saved);
  });

  it("keeps tables, code and quotes", () => {
    const text = "> Quote\n\n```ts\nconst a = 1;\n```\n\n~~gone~~ and `code`\n\n---\n\n- one\n  - two";
    expect(open(text).getMarkdown().trim()).toBe(text);
    const table = open("| a | b |\n| --- | --- |\n| 1 | 2 |").getMarkdown();
    expect(open(table).getMarkdown()).toBe(table);
    expect(table).toMatch(/\| a\s+\| b\s+\|/);
  });

  it("only takes in pictures from our own library when pasting", () => {
    const text = open(
      '<p>Hi</p><img src="https://evil.test/x.png"><figure><img src="/media/library/a.webp" alt="A" title="10x20 Cap"><figcaption>Cap</figcaption></figure>',
      "html",
    ).getMarkdown();
    expect(text).not.toContain("evil.test");
    expect(text).toContain('![A](/media/library/a.webp "10x20 Cap")');
    expect(text.match(/Cap/g)).toHaveLength(1);
  });
});

it("writes and reads image titles", () => {
  expect(parseImageTitle(formatImageTitle(10, 20, "A  cat"))).toEqual({ width: 10, height: 20, caption: "A cat" });
  expect(formatImageTitle(10, 20)).toBe("10x20");
});

it("accepts web, mail and own-site links only", () => {
  expect(cleanLink("example.com/a")).toBe("https://example.com/a");
  expect(cleanLink("/work/anonify")).toBe("/work/anonify");
  for (const bad of ["javascript:alert(1)", "//evil.test", "data:text/html,x", "two words", ""]) expect(cleanLink(bad)).toBeNull();
});

it("never sends anyone to another site after signing in", () => {
  expect(safeNext("/admin/posts?x=1")).toBe("/admin/posts?x=1");
  for (const bad of [null, "https://evil.test", "//evil.test/admin", "/\\evil.test", "/administrator", "/admin/../login"])
    expect(safeNext(bad)).toBe("/admin");
});

it("makes readable addresses", () => {
  expect(slugify("  Where's the live demo? ")).toBe("wheres-the-live-demo");
  expect(slugify("কলকাতা")).toBe("");
});

it("keeps the spaces in a caption while it is typed", async () => {
  const updateAttributes = vi.fn();
  render(<ImageFields editor={{ commands: { updateAttributes } } as unknown as Editor} alt="" title="10x20" />);
  await userEvent.type(screen.getByLabelText(/Caption/), "Two words");
  expect(screen.getByLabelText(/Caption/)).toHaveValue("Two words");
  expect(updateAttributes).toHaveBeenLastCalledWith("image", { title: "10x20 Two words" });
});
