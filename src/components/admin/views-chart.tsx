"use client";

import { useState } from "react";
import type { DayCount } from "@/features/analytics/report";

const format = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const label = (day: string) => format.format(new Date(day));
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** The next round number up, so the top line reads easily and is always a whole, even count. */
export function niceMax(value: number): number {
  if (value <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 4, 6, 8, 10].map((step) => step * power).find((step) => step >= value && step % 2 === 0) ?? 10 * power;
}

export function ViewsChart({ days }: { days: DayCount[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = niceMax(Math.max(...days.map((d) => d.views)));
  const total = days.reduce((sum, d) => sum + d.views, 0);
  const day = active === null ? null : days[active];
  const center = active === null ? 0 : ((active + 0.5) / days.length) * 100;
  const ticks = [0, Math.floor((days.length - 1) / 2), days.length - 1];

  return (
    <figure>
      <figcaption className="mb-4 text-xl">Page views per day</figcaption>
      <div className="grid grid-cols-[auto_1fr] gap-x-3">
        <div
          aria-hidden="true"
          className="flex h-56 flex-col justify-between text-right text-[0.9375rem] leading-none text-muted-foreground tabular-nums"
        >
          {[max, max / 2, 0].map((tick) => (
            <span key={tick} className="-my-2">
              {tick}
            </span>
          ))}
        </div>
        <div
          className="relative h-56"
          role="img"
          aria-label={`${count(total, "page view")} over ${days.length} days. The table below has every day.`}
          onPointerLeave={() => setActive(null)}
        >
          {[0, 50, 100].map((top) => (
            <div key={top} className="absolute inset-x-0 border-t" style={{ top: `${top}%` }} />
          ))}
          <div className="absolute inset-0 flex">
            {days.map((d, i) => (
              // The whole height reacts, not only the bar, so quiet days are easy to read too
              <div
                key={d.day}
                className="flex h-full min-w-0 flex-1 items-end justify-center px-px"
                onPointerEnter={() => setActive(i)}
                onPointerDown={() => setActive(i)}
              >
                <div
                  className="w-full max-w-6 rounded-t-[4px] bg-accent-ink transition-opacity"
                  style={{ height: `${(d.views / max) * 100}%`, opacity: active === null || active === i ? 1 : 0.45 }}
                />
              </div>
            ))}
          </div>
          {day && (
            <div
              className="pointer-events-none absolute -top-2 z-10 rounded-md bg-primary px-3 py-2 text-[0.9375rem] leading-snug whitespace-nowrap text-primary-foreground"
              style={{ left: `${center}%`, transform: `translate(${center > 80 ? "-100%" : center < 20 ? "0" : "-50%"}, -100%)` }}
            >
              <strong className="block">{count(day.views, "view")}</strong>
              {label(day.day)}, {count(day.visitors, "visitor")}
            </div>
          )}
        </div>
        <div aria-hidden="true" className="col-start-2 mt-3 flex justify-between text-[0.9375rem] text-muted-foreground">
          {ticks.map((i) => (
            <span key={i}>{label(days[i].day)}</span>
          ))}
        </div>
      </div>
      <details className="mt-4">
        <summary className="flex min-h-11 w-fit cursor-pointer items-center underline underline-offset-4">Show as a table</summary>
        <div className="max-h-80 max-w-md overflow-y-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left">
                <th className="py-2">Day</th>
                <th className="py-2 text-right">Views</th>
                <th className="py-2 text-right">Visitors</th>
              </tr>
            </thead>
            <tbody>
              {days.toReversed().map((d) => (
                <tr key={d.day} className="border-t tabular-nums">
                  <td className="py-2">{label(d.day)}</td>
                  <td className="py-2 text-right">{d.views}</td>
                  <td className="py-2 text-right">{d.visitors}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
