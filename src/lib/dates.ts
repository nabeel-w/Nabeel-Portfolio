const month = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

/** "Sep 2025 to now", or null when the start date has not been announced. */
export function period(start: Date | null, end: Date | null): string | null {
  if (!start) return null;
  const from = month.format(start);
  if (!end) return `${from} to now`;
  const to = month.format(end);
  return from === to ? from : `${from} to ${to}`;
}

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export const longDate = (iso: string) => day.format(new Date(iso));
