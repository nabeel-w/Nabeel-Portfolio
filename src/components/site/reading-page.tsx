import type { ReactNode } from "react";
import type { Locale } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
import type { Heading } from "@/lib/headings";
import type { Cover } from "@/features/content/queries";
import { cn } from "@/lib/utils";
import { CoverImage } from "./cover-image";
import { SiteHeader } from "./header";

type Props = {
  title: string;
  lead: string;
  meta?: ReactNode;
  /** Leave it out when the text already shows the same picture */
  cover?: Cover | null;
  contents?: Heading[];
  contentsTitle?: string;
  /** Goes beside the text where there is room, and after it where there isn't */
  side?: ReactNode;
  /** Goes below everything, over the full width */
  after?: ReactNode;
  locale?: Locale;
  /** The English address of this page */
  here?: string;
  /** The same for the language switch: the closest page that exists in the other language, if it isn't this one */
  path?: string;
  children: ReactNode;
};

/** The white room: header, a title block and calm long-form content. Text is 42rem wide, pictures and details 52rem. */
export function ReadingPage({
  title,
  lead,
  meta,
  cover,
  contents = [],
  contentsTitle,
  side,
  after,
  locale = "en",
  here,
  path = here,
  children,
}: Props) {
  const listed = contents.length > 2;
  return (
    <div className="room">
      <SiteHeader locale={locale} path={path} here={here} />
      <main id="main" className="wrap pt-8 pb-20 sm:pt-20 sm:pb-28">
        <h1 className="max-w-[22ch] text-title wrap-break-word">{title}</h1>
        <p className="mt-5 max-w-[42rem] text-lg text-muted-foreground sm:text-xl">{lead}</p>
        {meta}
        {cover && (
          <div className="mt-12 max-w-[52rem]">
            <CoverImage cover={cover} sizes="(min-width: 1024px) 52rem, 92vw" className="rounded-sm" first />
          </div>
        )}
        <div className="mt-14 xl:flex xl:justify-between xl:gap-12">
          <div className="min-w-0 grow">{children}</div>
          {(listed || side) && (
            <div className={cn("shrink-0 xl:w-60", !side && "max-xl:hidden")}>
              <div className="grid gap-12 xl:sticky xl:top-20">
                {listed && (
                  // Phones and tablets get the text straight away
                  <nav aria-labelledby="toc-title" className="hidden xl:block">
                    <h2 id="toc-title" className="text-xl">
                      {contentsTitle ?? pages[locale].blog.inThisPost}
                    </h2>
                    <ul className="mt-4 grid gap-3">
                      {contents.map((heading) => (
                        <li key={heading.id}>
                          <a
                            href={`#${heading.id}`}
                            className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                          >
                            {heading.text}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </nav>
                )}
                {side}
              </div>
            </div>
          )}
        </div>
        {after}
      </main>
    </div>
  );
}
