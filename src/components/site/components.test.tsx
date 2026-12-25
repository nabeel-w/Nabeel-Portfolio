import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { serialise } from "@/features/seo/json-ld";
import { HeroStage } from "./hero-stage";
import { parseImageTitle } from "@/lib/image-title";
import { Markdown } from "./markdown";

const startHeroScene = vi.hoisted(() => vi.fn());
vi.mock("./hero-scene", () => ({ startHeroScene }));

describe("Markdown", () => {
  it("never renders raw HTML", () => {
    const { container } = render(<Markdown>{'<img src=x onerror="alert(1)"><script>alert(1)</script>'}</Markdown>);
    expect(container.querySelector("script, img")).toBeNull();
  });

  it("drops javascript: links", () => {
    render(<Markdown>{"[click](javascript:alert(1))"}</Markdown>);
    expect(screen.getByText("click").getAttribute("href") ?? "").not.toContain("javascript");
  });

  it("puts pictures in a figure with a caption, not in a paragraph", () => {
    const { container } = render(<Markdown>{'![A cat](/cat-anim.webp "300x200 My cat")'}</Markdown>);
    expect(screen.getByAltText("A cat")).toHaveAttribute("width", "300");
    expect(screen.getByText("My cat").tagName).toBe("FIGCAPTION");
    expect(container.querySelector("p figure")).toBeNull();
    expect(container.querySelector("source")).toHaveAttribute("srcset", "/cat-still.webp");
  });

  it("reads the size and caption from the title", () => {
    expect(parseImageTitle("300x200")).toEqual({ width: 300, height: 200, caption: "" });
    expect(parseImageTitle("Just words").caption).toBe("Just words");
  });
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
