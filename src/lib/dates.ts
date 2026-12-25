import type { Locale } from "@/i18n/locale";

const tags = { en: "en-GB", de: "de-DE" } as const;
const formats = (options: Intl.DateTimeFormatOptions) => ({
  en: new Intl.DateTimeFormat(tags.en, options),
  de: new Intl.DateTimeFormat(tags.de, options),
});

const month = formats({ month: "short", year: "numeric", timeZone: "UTC" });
const until = { en: { now: "to now", to: "to" }, de: { now: "bis heute", to: "bis" } };

/** "Sep 2025 to now", or null when the start date has not been announced. */
export function period(start: Date | null, end: Date | null, locale: Locale = "en"): string | null {
  if (!start) return null;
  const from = month[locale].format(start);
  if (!end) return `${from} ${until[locale].now}`;
  const to = month[locale].format(end);
  return from === to ? from : `${from} ${until[locale].to} ${to}`;
}

/** Where the author lives. A post published just after midnight should carry that day's date. Change to Europe/Berlin after the move. */
export const HOME_TIME_ZONE = "Asia/Kolkata";

const day = formats({ day: "numeric", month: "long", year: "numeric", timeZone: HOME_TIME_ZONE });
const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: HOME_TIME_ZONE });

export const longDate = (iso: string, locale: Locale = "en") => day[locale].format(new Date(iso));

export const longDateTime = (iso: string) => `${longDate(iso)}, ${clock.format(new Date(iso))}`;
