import { expect, it } from "vitest";
import { partsOf } from "./series";

const post = (slug: string, order: number | null, publishedAt: string, series = "s") => ({
  ...{ slug, publishedAt },
  series: { slug: series, title: "S", order },
});

it("puts parts in order, and unnumbered ones last by date", () => {
  const posts = [
    post("d", null, "2026-04"),
    post("c", null, "2026-03"),
    post("b", 2, "2026-01"),
    post("a", 1, "2026-02"),
    post("x", 1, "2026", "other"),
  ];
  expect(partsOf(posts[0], posts).map((p) => p.slug)).toEqual(["a", "b", "c", "d"]);
  expect(partsOf({ ...posts[0], series: null }, posts)).toEqual([]);
});
