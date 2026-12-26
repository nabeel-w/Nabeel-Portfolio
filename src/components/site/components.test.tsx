import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { serialise } from "@/features/seo/json-ld";
import { HeroStage } from "./hero-stage";
import { mainHeadings } from "@/lib/headings";
import { parseImageTitle } from "@/lib/image-title";
import { Markdown } from "./markdown";
import { SomethingBroke } from "./something-broke";

const startHeroScene = vi.hoisted(() => vi.fn());
vi.mock("./hero-scene", () => ({ startHeroScene }));

describe("Markdown", () => {
  it("never renders raw HTML", () => {
    const { container } = render(<Markdown>{'<img src=x onerror="alert(1)"><script>alert(1)</script>'}</Markdown>);
    expect(container.querySelector("script, img")).toBeNull();
  });

  it("turns marked quotes into titled boxes, and leaves other quotes alone", () => {
    const { container } = render(<Markdown locale="de">{"> [!TIP]\n> Kurz *halten*.\n\n> Nur ein Zitat\n\n> [!OTHER] x"}</Markdown>);
    expect(screen.getByRole("note")).toHaveTextContent("Tipp Kurz halten.");
    expect(screen.getByText("Tipp")).toHaveClass("callout-title");
    expect(container.querySelectorAll("blockquote")).toHaveLength(2);
  });

  it("drops javascript: links", () => {
    render(<Markdown>{"[click](javascript:alert(1))"}</Markdown>);
    expect(screen.getByText("click").getAttribute("href") ?? "").not.toContain("javascript");
  });

  it("puts pictures in a figure with a caption, and lets people stop the moving ones", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
    const { container } = render(<Markdown>{'![A cat](/cat-anim.webp "300x200 My cat")'}</Markdown>);
    expect(screen.getByAltText("A cat")).toHaveAttribute("width", "300");
    expect(screen.getByText("My cat").tagName).toBe("FIGCAPTION");
    expect(container.querySelector("p figure")).toBeNull();
    expect(container.querySelector("source")).toHaveAttribute("srcset", "/cat-still.webp");
    fireEvent.click(screen.getByRole("button", { name: "Pause: A cat" }));
    expect(screen.getByAltText("A cat")).toHaveAttribute("src", "/cat-still.webp");
    expect(container.querySelector("source")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Play: A cat" }));
    expect(screen.getByAltText("A cat")).toHaveAttribute("src", "/cat-anim.webp");
  });

  it("gives headings the ids that the contents list links to", () => {
    const post = "## The **bold** plan\n\n### Setup\n\n## Setup\n\n```md\n## Not a heading\n```\n\n## What's `next`?";
    const { container } = render(<Markdown>{post}</Markdown>);
    const onPage = [...container.querySelectorAll("h2")].map((h) => ({ id: h.id, text: h.textContent }));
    expect(mainHeadings(post)).toEqual(onPage);
    expect(onPage.map((h) => h.id)).toEqual(["the-bold-plan", "setup-1", "whats-next"]);
  });

  it("colours code and copies it as plain text", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const { container } = render(<Markdown>{'```ts\nconst a = "b";\n```'}</Markdown>);
    expect(container.querySelector(".hljs-keyword")).toHaveTextContent("const");
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    expect(await screen.findByText("Copied")).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith('const a = "b";\n');
  });

  it("reads the size and caption from the title", () => {
    expect(parseImageTitle("300x200")).toEqual({ width: 300, height: 200, caption: "" });
    expect(parseImageTitle("Just words").caption).toBe("Just words");
  });
});

it("says what broke, tries again, and hides the knocked-out character from screen readers", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const retry = vi.fn();
  const { container } = render(<SomethingBroke error={new Error("boom")} retry={retry} />);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Something broke");
  expect(container.querySelector(".sprite-knockout")).toHaveAttribute("aria-hidden", "true");
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(retry).toHaveBeenCalledOnce();
});

it("escapes < in JSON-LD", () => expect(serialise({ a: "</script>" })).not.toContain("<"));

describe("HeroStage", () => {
  const setup = (reduced: boolean) => {
    vi.stubGlobal("matchMedia", () => ({ matches: reduced }));
    vi.stubGlobal("requestIdleCallback", (run: () => void) => (run(), 1));
    vi.stubGlobal("cancelIdleCallback", () => {});

    return render(
      <HeroStage>
        <img className="hero-figure" alt="figure" />
      </HeroStage>,
    );
  };

  it("keeps the still image under reduced motion", async () => {
    setup(true);
    await new Promise((r) => setTimeout(r, 20));
    expect(startHeroScene).not.toHaveBeenCalled();
  });

  it("starts the scene otherwise, and stops it on unmount", async () => {
    const { unmount, container } = setup(false);
    await vi.waitFor(() => expect(container.querySelector("section")).toHaveAttribute("data-scene", "ready"));
    const { signal } = startHeroScene.mock.lastCall![0];
    unmount();
    expect(signal.aborted).toBe(true);
  });

  it("keeps the still image when WebGL fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    startHeroScene.mockRejectedValueOnce(new Error("no webgl"));
    const { container } = setup(false);
    await vi.waitFor(() => expect(console.warn).toHaveBeenCalled());
    expect(container.querySelector("section")).not.toHaveAttribute("data-scene");
  });
});
