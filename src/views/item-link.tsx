import Link from "next/link";
import type { ReactNode } from "react";
import { type Locale, localPath } from "@/i18n/locale";
import { pages } from "@/i18n/pages";

type Props = {
  locale: Locale;
  /** The language of the post or project. English ones stay reachable from German pages, and say so. */
  lang: Locale;
  path: string;
  className?: string;
  children: ReactNode;
};

export function ItemLink({ locale, lang, path, className, children }: Props) {
  const foreign = lang !== locale;
  return (
    <>
      <Link className={className} href={localPath(lang, path)} hrefLang={foreign ? lang : undefined} lang={foreign ? lang : undefined}>
        {children}
      </Link>
      {foreign && <span className="text-base text-muted-foreground"> ({pages[locale].blog.onlyEnglish})</span>}
    </>
  );
}
