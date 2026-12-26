import type { Stage } from "@/features/content/queries";
import type { Locale } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
import { cn } from "@/lib/utils";

type StopProps = { stage: Stage; label: string; remote: string; first?: boolean };

function Stop({ stage, label, remote, first }: StopProps) {
  return (
    <div className="relative max-lg:pl-9">
      {/* Where there is no room for the arc, a dotted line down the side joins the two */}
      <span
        aria-hidden="true"
        className={cn("absolute top-1.5 left-0 size-3 rounded-full border-2 border-accent-ink lg:hidden", first && "bg-accent-ink")}
      />
      {first && (
        <span aria-hidden="true" className="absolute top-6 -bottom-11 left-[5px] border-l-2 border-dotted border-accent-ink lg:hidden" />
      )}
      <p className="font-display text-accent-ink">{label}</p>
      <h3 className="mt-2 text-title">{stage.city}</h3>
      <p className="mt-4 text-lg">{stage.title}</p>
      <p className="text-muted-foreground">
        {stage.organisation}
        {stage.remote && `, ${remote}`}
      </p>
    </div>
  );
}

/** The stage-select screen: where the owner is, where they are going, and the levels already cleared. */
export function Journey({ stages, locale }: { stages: Stage[]; locale: Locale }) {
  const text = pages[locale].journey;
  const now = stages.find((s) => s.state === "now");
  const next = stages.find((s) => s.state === "next");
  const done = stages.filter((s) => s.state === "done");
  return (
    <section id="journey" aria-labelledby="journey-title" className="wrap py-20 sm:py-32">
      <h2 id="journey-title" className="text-title">
        {text.title}
      </h2>
      {now && next && (
        <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_minmax(8rem,16rem)_1fr] lg:items-start lg:gap-8">
          <Stop stage={now} label={text.now} remote={text.remote} first />
          <svg viewBox="0 0 240 90" aria-hidden="true" className="hidden w-full overflow-visible text-accent-ink lg:block">
            <path
              d="M6 80C60 4 180 4 234 80"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="2 9"
              strokeLinecap="round"
            />
            <circle cx="6" cy="80" r="6" fill="currentColor" />
            <circle cx="234" cy="80" r="6" fill="var(--background)" stroke="currentColor" strokeWidth="2" />
          </svg>
          <Stop stage={next} label={text.next} remote={text.remote} />
        </div>
      )}
      <h3 className="mt-20 text-xl">{text.cleared}</h3>
      {/* The rows share the columns of the list, so every company starts at the same place */}
      <ol className="mt-4 border-t sm:grid sm:grid-cols-[auto_1fr_auto] sm:gap-x-8 lg:grid-cols-[1.6fr_1fr_auto]">
        {done.map((s) => (
          <li key={s.id} className="grid border-b py-4 sm:col-span-3 sm:grid-cols-subgrid sm:items-baseline">
            <span>{s.title}</span>
            <span className="text-muted-foreground">{s.organisation}</span>
            <span className="text-muted-foreground max-sm:mt-1 max-sm:text-[0.9375rem] max-sm:opacity-80 sm:text-right sm:whitespace-nowrap">
              {s.period}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
