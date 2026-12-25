import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/admin/page-title";
import { ViewsChart } from "@/components/admin/views-chart";
import { getReport } from "@/features/analytics/report";
import { requireAdmin } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Visitors" };

const ranges = [7, 30, 90];
const countries = new Intl.DisplayNames("en", { type: "region" });
const number = new Intl.NumberFormat("en-GB");

function country(code: string) {
  return /^[A-Z]{2}$/.test(code) ? (countries.of(code) ?? code) : "Unknown";
}

function Ranking({ title, unit, rows, empty }: { title: string; unit: string; rows: { key: string; count: number }[]; empty: string }) {
  return (
    <section>
      <h2 className="mb-3 text-xl">{title}</h2>
      {rows.length === 0 ? (
        <p className="border-t pt-3 text-muted-foreground">{empty}</p>
      ) : (
        <table className="w-full border-t">
          <thead className="sr-only">
            <tr>
              <th>{title}</th>
              <th>{unit}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-b">
                <td className="py-2.5 pr-4 break-all">{row.key}</td>
                <td className="py-2.5 text-right tabular-nums">{number.format(row.count)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default async function VisitorsPage({ searchParams }: PageProps<"/admin/visitors">) {
  const { db } = await requireAdmin();
  const asked = Number((await searchParams).days);
  const days = ranges.includes(asked) ? asked : 30;
  const report = await getReport(db, days, new Date());
  const sum = (key: "views" | "visitors") => report.daily.reduce((total, day) => total + day[key], 0);
  const figures = [
    { label: "Page views", value: sum("views") },
    { label: "Visitors", value: sum("visitors") },
    { label: "Page views, all time", value: report.allTime },
  ];
  return (
    <div className="max-w-[72rem]">
      <PageTitle title="Visitors">
        Counted without cookies. Someone who comes back another day counts as a new visitor. Your own visits are left out while you&rsquo;re
        signed in, and so is anyone whose browser asks not to be counted. Brave always asks that.
      </PageTitle>
      <nav aria-label="Period" className="mb-8 flex flex-wrap gap-2">
        {ranges.map((range) => (
          <Link
            key={range}
            href={`/admin/visitors?days=${range}`}
            aria-current={range === days ? "page" : undefined}
            className={cn("flex min-h-11 items-center rounded-md border px-4 hover:bg-accent", range === days && "bg-accent font-bold")}
          >
            Last {range} days
          </Link>
        ))}
      </nav>
      <dl className="mb-10 flex flex-wrap gap-x-16 gap-y-6">
        {figures.map((figure) => (
          <div key={figure.label} className="flex flex-col-reverse">
            <dt className="text-muted-foreground">{figure.label}</dt>
            <dd className="font-display text-title leading-none">{number.format(figure.value)}</dd>
          </div>
        ))}
      </dl>
      <ViewsChart days={report.daily} />
      <p className="mt-4">
        <a className="text-link" href="/admin/visitors/export" download>
          Download daily totals (CSV)
        </a>
      </p>
      <div className="mt-14 grid gap-x-14 gap-y-12 md:grid-cols-2">
        <Ranking title="Pages" unit="Views" rows={report.pages} empty="No views yet." />
        <Ranking title="Where people came from" unit="Visitors" rows={report.sources} empty="No visitors yet." />
        <Ranking title="Posts read to the end" unit="Visitors" rows={report.reads} empty="Nobody has finished a post yet." />
        <Ranking title="Links followed" unit="Clicks" rows={report.clicks} empty="No links followed yet." />
        <Ranking
          title="Countries"
          unit="Visitors"
          rows={report.countries.map((row) => ({ ...row, key: country(row.key) }))}
          empty="No visitors yet."
        />
        <Ranking title="Devices" unit="Visitors" rows={report.devices} empty="No visitors yet." />
      </div>
    </div>
  );
}
