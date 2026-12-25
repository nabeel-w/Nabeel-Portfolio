import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DecodeTitles } from "./decode";

const calm = (reduced: boolean) => vi.stubGlobal("matchMedia", () => ({ matches: reduced }));
beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const show = () => {
  render(
    <>
      <DecodeTitles />
      <a href="/x" className="decode">
        Anonify 2.0
      </a>
    </>,
  );
  return screen.getByRole("link");
};
const point = (link: HTMLElement, pointerType = "mouse") => {
  const event = new MouseEvent("pointerover", { bubbles: true });
  Object.defineProperty(event, "pointerType", { value: pointerType });
  fireEvent(link, event);
};

it("spells a title out over the real text, then leaves no trace", () => {
  calm(false);
  const link = show();
  point(link);
  expect(link.dataset.decode).toMatch(/^.{7} .{3}$/);
  expect(link).toHaveTextContent("Anonify 2.0");
  act(() => void vi.advanceTimersByTime(300));
  expect(link.dataset.decode).toMatch(/^Anoni/);
  act(() => void vi.advanceTimersByTime(300));
  expect(link).not.toHaveAttribute("data-decode");
});

it("stays still for touch and for people who prefer less motion", () => {
  calm(false);
  const link = show();
  point(link, "touch");
  expect(link).not.toHaveAttribute("data-decode");
  calm(true);
  point(link);
  expect(link).not.toHaveAttribute("data-decode");
});
