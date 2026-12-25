const month = new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

/** "Sep 2025 to now", or null when the start date has not been announced. */
export function period(start: Date | null, end: Date | null): string | null {
  if (!start) return null;
  const from = month.format(start);
  if (!end) return `${from} to now`;
  const to = month.format(end);
  return from === to ? from : `${from} to ${to}`;
}

/** Where the author lives. A post published just after midnight should carry that day's date. Change to Europe/Berlin after the move. */
export const HOME_TIME_ZONE = "Asia/Kolkata";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: HOME_TIME_ZONE });
const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: HOME_TIME_ZONE });

export const longDate = (iso: string) => day.format(new Date(iso));

export const longDateTime = (iso: string) => `${longDate(iso)}, ${clock.format(new Date(iso))}`;
