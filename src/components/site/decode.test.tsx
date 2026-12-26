import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { DecodeTitles } from "./decode";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

let show: (visible: boolean) => void;
const watched = new Set<Element>();

beforeEach(() => {
  vi.useFakeTimers();
  watched.clear();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(report: (entries: { isIntersecting: boolean; target: Element }[]) => void) {
        show = (isIntersecting) => act(() => report([...watched].map((target) => ({ isIntersecting, target }))));
      }
      observe = (title: Element) => watched.add(title);
      unobserve = (title: Element) => watched.delete(title);
      disconnect = () => watched.clear();
    },
  );
});
afterEach(() => void vi.useRealTimers());

const page = (reduced: boolean) => {
  vi.stubGlobal("matchMedia", () => ({ matches: reduced }));
  render(
    <>
      <a href="/x" className="decode">
        Anonify 2.0
      </a>
      <DecodeTitles />
    </>,
  );
  return screen.getByRole("link");
};

it("spells a title out once when it comes into view, then leaves no trace", () => {
  const link = page(false);
  show(false);
  expect(link).not.toHaveAttribute("data-decode");
  show(true);
  expect(link.dataset.decode).toMatch(/^.{7} .{3}$/);
  expect(link).toHaveTextContent("Anonify 2.0");
  act(() => void vi.advanceTimersByTime(300));
  expect(link.dataset.decode).toMatch(/^Anoni/);
  act(() => void vi.advanceTimersByTime(300));
  expect(link).not.toHaveAttribute("data-decode");
  show(true);
  expect(link).not.toHaveAttribute("data-decode");
});

it("stays still for people who prefer less motion", () => {
  page(true);
  expect(watched.size).toBe(0);
});
