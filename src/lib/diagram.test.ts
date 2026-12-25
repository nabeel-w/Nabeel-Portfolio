import { describe, expect, it } from "vitest";
import { projects } from "@/content/fallback";
import * as german from "@/content/german";
import { posts } from "@/content/posts";
import { brokenDiagram, draw } from "./diagram";

const chart = "flowchart LR\n  A[Upload a file] --> B[Find what is sensitive] --> C[You decide] --> D[A new file]";
const block = (code: string) => `Text\n\n\`\`\`mermaid\n${code}\n\`\`\`\n`;

describe("draw", () => {
  it("stacks a sideways chart when there is little room", async () => {
    const [wide, narrow] = [await draw(chart, "a"), await draw(chart, "a", 320)];
    expect(wide.width).toBeGreaterThan(600);
    expect(narrow.width).toBeLessThanOrEqual(320);
    expect(narrow.svg).toContain("Find what is");
  });

  it("gives the same drawing every time, so pages can be cached", async () => {
    expect((await draw(chart, "a")).svg).toBe((await draw(chart, "a")).svg);
  });

  it("drops scripts and script links, and ignores attempts to switch that off", async () => {
    const nasty = `%%{init: {"securityLevel": "loose"}}%%\nflowchart TD\n  A["<img src=x onerror=alert(1)><script>alert(1)</script>"] --> B\n  click B href "javascript:alert(1)"`;
    const { svg } = await draw(nasty, "a");
    expect(svg).not.toMatch(/<script|<img|<foreignObject|javascript:|\son\w+=/i);
  });
});

describe("brokenDiagram", () => {
  it("names the diagram and the line", async () => {
    expect(await brokenDiagram(block(chart) + block("flowchart TD\n  A--"))).toMatch(/^Diagram 2, line 2: /);
    expect(await brokenDiagram(block("not a diagram"))).toMatch(/^Diagram 1, line 1: /);
  });

  it("leaves other code alone", async () => {
    expect(await brokenDiagram("```ts\nflowchart--\n```\n\n" + block(chart))).toBeNull();
  });

  it("finds nothing wrong in what ships with the site", async () => {
    const all = [...projects, ...posts, ...Object.values(german.projects), ...Object.values(german.posts)];
    expect(await Promise.all(all.map((item) => brokenDiagram(item.body)))).toEqual(all.map(() => null));
  });
});
