import type { ReactNode } from "react";
import type { Locale } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
import type { Heading } from "@/lib/headings";
import { SiteHeader } from "./header";

type Props = {
  title: string;
  lead: string;
  meta?: ReactNode;
  contents?: Heading[];
  locale?: Locale;
  /** The English address, for the language switch */
  path?: string;
  children: ReactNode;
};

/** The white room: header, a title block and calm long-form content. */
export function ReadingPage({ title, lead, meta, contents = [], locale = "en", path, children }: Props) {
  return (
    <div className="room">
      <SiteHeader locale={locale} path={path} />
      <main id="main" className="wrap pt-12 pb-28 sm:pt-20">
        <h1 className="max-w-[22ch] text-title">{title}</h1>
        <p className="mt-5 max-w-[42rem] text-xl text-muted-foreground">{lead}</p>
        {meta}
        <div className="mt-14 xl:flex xl:justify-between">
          <div className="min-w-0 grow">{children}</div>
          {contents.length > 2 && (
            // Beside the text where there is room. Phones get the text straight away
            <nav aria-labelledby="toc-title" className="hidden w-56 shrink-0 xl:block">
              <div className="sticky top-10">
                <h2 id="toc-title" className="text-xl">
                  {pages[locale].blog.inThisPost}
                </h2>
                <ul className="mt-4 grid gap-3">
                  {contents.map((heading) => (
                    <li key={heading.id}>
                      <a href={`#${heading.id}`} className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                        {heading.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </nav>
          )}
        </div>
      </main>
    </div>
  );
}
