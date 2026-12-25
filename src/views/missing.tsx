import Link from "next/link";
import { SiteHeader } from "@/components/site/header";
import { Sprite } from "@/components/site/sprite";
import { type Locale, localPath } from "@/i18n/locale";
import { pages } from "@/i18n/pages";

export function Missing({ locale }: { locale: Locale }) {
  const text = pages[locale].missing;
  return (
    <>
      <SiteHeader locale={locale} />
      <main id="main" className="wrap grid items-center gap-10 py-12 md:grid-cols-2">
        <div>
          <h1 className="text-title">{text.title}</h1>
          <p className="mt-5 text-lg text-muted-foreground">{text.text}</p>
          <p className="mt-8">
            <Link className="text-link" href={localPath(locale, "/")}>
              {text.back}
            </Link>
          </p>
        </div>
        <Sprite name="lost" />
      </main>
    </>
  );
}
