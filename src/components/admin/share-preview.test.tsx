import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SharePreview } from "./share-preview";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const settle = () => act(() => vi.advanceTimersByTime(600));

function Form() {
  return (
    <form>
      <input name="title" aria-label="Title" defaultValue="Hello & welcome" />
      <input name="german.title" aria-label="German title" defaultValue="" />
      <SharePreview
        german="german.title"
        read={(field, locale) => ({
          title: field(locale === "de" ? "german.title" : "title"),
          text: "What it is about",
          note: "Today",
          path: "/blog/hello",
        })}
      />
    </form>
  );
}

it("draws the picture from what is typed and frames it per app", () => {
  render(<Form />);
  settle();
  expect(screen.getByRole("img")).toHaveAttribute("src", "/admin/card?title=Hello+%26+welcome&note=Today");

  fireEvent.input(screen.getByLabelText("Title"), { target: { value: "New name" } });
  settle();
  expect(screen.getByRole("img")).toHaveAccessibleName("Share picture: New name");

  fireEvent.click(screen.getByRole("button", { name: "WhatsApp" }));
  expect(screen.getByRole("button", { name: "WhatsApp" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByText("What it is about")).toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "Google" }));
  expect(screen.getByText("New name | Nabeel Wasif")).toBeInTheDocument();
  expect(screen.getByText(/› blog › hello$/)).toBeInTheDocument();
});

it("offers German once there is a German title", () => {
  render(<Form />);
  settle();
  expect(screen.queryByRole("button", { name: "Show German" })).toBeNull();
  fireEvent.input(screen.getByLabelText("German title"), { target: { value: "Hallo" } });
  settle();
  fireEvent.click(screen.getByRole("button", { name: "Show German" }));
  settle();
  expect(screen.getByRole("img")).toHaveAccessibleName("Share picture: Hallo");
});
