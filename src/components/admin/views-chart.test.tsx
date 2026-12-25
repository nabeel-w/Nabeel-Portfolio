import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { niceMax, ViewsChart } from "./views-chart";

it("picks round, even limits that fit the data", () => {
  for (const value of [0, 3, 5, 11, 47, 99, 101, 950, 1234]) {
    const max = niceMax(value);
    expect(max).toBeGreaterThanOrEqual(value);
    expect(max % 2).toBe(0);
  }
  expect([niceMax(0), niceMax(5), niceMax(47), niceMax(1234)]).toEqual([4, 6, 60, 2000]);
});

it("describes itself and shows a day on hover", () => {
  render(
    <ViewsChart
      days={[
        { day: "2026-12-25", views: 1, visitors: 1 },
        { day: "2026-12-26", views: 3, visitors: 2 },
      ]}
    />,
  );
  const chart = screen.getByRole("img", { name: /4 page views over 2 days/ });
  fireEvent.pointerEnter(chart.querySelectorAll(".flex-1")[1]);
  expect(chart).toHaveTextContent("3 views26 Dec, 2 visitors");
});
