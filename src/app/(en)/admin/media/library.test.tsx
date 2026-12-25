import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({ replaceImage: vi.fn(), uploadImage: vi.fn(), deleteImage: vi.fn(), saveImageAlt: vi.fn() }));
vi.mock("@/features/admin/actions", () => actions);
import { Library } from "./library";

const image = (id: string, uses: { title: string; href: string }[]) => ({
  ...{
    id,
    url: `/media/library/${id}.webp`,
    still: null,
    width: 10,
    height: 20,
    alt: `Picture ${id}`,
    altGerman: "",
    filename: `${id}.png`,
  },
  uses,
});
const used = image("one", [{ title: "My post", href: "/admin/posts/p1" }]);
const card = (name: string) => within(screen.getByRole("img", { name }).closest("li")!);

it("says where an image is used, and offers deleting only when it isn't", () => {
  render(<Library images={[used, image("two", [])]} />);
  expect(card("Picture one").getByRole("link", { name: "My post" })).toHaveAttribute("href", "/admin/posts/p1");
  expect(card("Picture one").queryByText("Delete")).toBeNull();
  expect(card("Picture two").getByText("Delete")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: /Only show the 1 not used/ }));
  expect(screen.queryByRole("img", { name: "Picture one" })).toBeNull();
  expect(screen.getByRole("img", { name: "Picture two" })).toBeInTheDocument();
});

it("sends a new file for the image it belongs to", async () => {
  actions.replaceImage.mockResolvedValue({ image: used });
  render(<Library images={[used]} />);
  fireEvent.change(screen.getByLabelText("Choose the new file"), {
    target: { files: [new File(["x"], "new.png", { type: "image/png" })] },
  });
  await waitFor(() => expect(screen.getByText("Replaced.")).toBeInTheDocument());
  const form: FormData = actions.replaceImage.mock.calls[0][0];
  expect([form.get("id"), (form.get("file") as File).name]).toEqual(["one", "new.png"]);
  expect(actions.uploadImage).not.toHaveBeenCalled();
});
