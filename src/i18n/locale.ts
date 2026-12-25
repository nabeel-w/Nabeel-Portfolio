export const locales = ["en", "de"] as const;
export type Locale = (typeof locales)[number];

/** English lives at the root, German under /de. `path` is always the English one: "/", "/blog", "/#contact". */
export function localPath(locale: Locale, path: string): string {
  if (locale === "en") return path;
  return `/de${path === "/" ? "" : path.replace(/^\/#/, "#")}`;
}

export const otherLocale = (locale: Locale): Locale => (locale === "en" ? "de" : "en");
