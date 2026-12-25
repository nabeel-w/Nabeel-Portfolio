import type { Stage } from "@/features/content/queries";
import type { Locale } from "@/i18n/locale";
import { pages } from "@/i18n/pages";

function Stop({ stage, label, remote }: { stage: Stage; label: string; remote: string }) {
  return (
    <div>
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
    <section id="journey" aria-labelledby="journey-title" className="wrap py-24 sm:py-32">
      <h2 id="journey-title" className="text-title">
        {text.title}
      </h2>
      {now && next && (
        <div className="mt-14 grid gap-10 md:grid-cols-[1fr_minmax(8rem,16rem)_1fr] md:items-start md:gap-8">
          <Stop stage={now} label={text.now} remote={text.remote} />
          <svg viewBox="0 0 240 90" aria-hidden="true" className="hidden w-full overflow-visible text-accent-ink md:block">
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
      <ol className="mt-4 border-t">
        {done.map((s) => (
          <li key={s.id} className="grid gap-x-8 border-b py-4 sm:grid-cols-[1fr_1fr_auto]">
            <span>{s.title}</span>
            <span className="text-muted-foreground">{s.organisation}</span>
            <span className="text-muted-foreground sm:text-right">{s.period}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
