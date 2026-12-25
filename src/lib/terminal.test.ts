import { describe, expect, it } from "vitest";
import { pluck } from "./sound";
import { run } from "./terminal";

describe("terminal", () => {
  it("goes places", () => {
    expect(run("cd /blog").go).toBe("/blog");
    expect(run("  ABOUT ").go).toBe("/about");
    expect(run("sudo hire nabeel").go).toBe("/#contact");
    expect(run("cd contact", "de")).toEqual({ lines: ["Öffne contact …"], go: "/de#contact" });
  });

  it("answers nonsense without going anywhere", () => {
    for (const input of ["", "cd", "cd https://evil.example", "constructor", "cd __proto__", "sudo rm -rf /"])
      expect(run(input).go, input).toBeUndefined();
  });

  it("closes and clears", () => {
    expect(run("exit").close).toBe(true);
    expect(run("clear").clear).toBe(true);
  });
});

it("makes a string that rings, fades and never clips", () => {
  const note = pluck(110, 8000, 1);
  const loudest = (from: number, to: number) => Math.max(...note.slice(from, to).map(Math.abs));
  expect(loudest(0, 8000)).toBeLessThanOrEqual(1);
  expect(loudest(1000, 2000)).toBeGreaterThan(0.01);
  expect(loudest(7000, 8000)).toBeLessThan(loudest(0, 1000));
  expect(Math.abs(note.at(-1)!)).toBeLessThan(0.001);
});
