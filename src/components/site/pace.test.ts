import { expect, it, vi } from "vitest";
import { QUALITY, watchPace } from "./pace";

const play = (frames: number, took: number, pace: (now: number) => void, from = 1000) => {
  for (let i = 0; i < frames; i++) pace(from + i * took);
};

it("leaves a smooth scene alone, whatever happens while it starts or is hidden", () => {
  const onSlow = vi.fn();
  const pace = watchPace(onSlow);
  play(40, 100, pace);
  play(600, 16.7, pace, 60_000);
  play(600, 16.7, pace, 900_000);
  expect(onSlow).not.toHaveBeenCalled();
});

it("steps down once per slow stretch, and stops at the lightest", () => {
  const onSlow = vi.fn();
  play(1000, 40, watchPace(onSlow));
  expect(onSlow.mock.calls.map(([step]) => step)).toEqual(QUALITY.slice(1));
});
