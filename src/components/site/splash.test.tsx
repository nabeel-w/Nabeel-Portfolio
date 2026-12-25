import { act, render } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { Splash } from "./splash";

const splash = () => document.getElementById("splash")!;

beforeEach(() => {
  vi.useFakeTimers();
  Object.defineProperty(document, "fonts", { configurable: true, value: { ready: Promise.resolve() } });
  // In a browser the inline script does this before the page is painted
  Object.defineProperty(HTMLDivElement.prototype, "hidden", {
    configurable: true,
    get() {
      return this.dataset.off === "1";
    },
    set(value: boolean) {
      this.dataset.off = value ? "1" : "0";
    },
  });
  return () => {
    vi.useRealTimers();
    Reflect.deleteProperty(HTMLDivElement.prototype, "hidden");
  };
});

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

it("shows each step and leaves when everything is ready", async () => {
  const { container } = render(<Splash />);
  splash().hidden = false;
  document.dispatchEvent(new Event("hero-ready"));
  await wait(400);
  expect(container).toHaveTextContent("Combing the curls");
  await wait(800);
  expect(container).toHaveTextContent("Ready");
  await wait(400);
  expect(splash()).toHaveAttribute("data-leaving");
  await wait(700);
  expect(splash().hidden).toBe(true);
});

it("leaves after three seconds even if the scene never loads", async () => {
  render(<Splash />);
  await wait(2900);
  expect(splash()).not.toHaveAttribute("data-leaving");
  await wait(200);
  expect(splash()).toHaveAttribute("data-leaving");
});
