import Link from "next/link";
import type { ReactNode } from "react";
import { DecodeTitles } from "@/components/site/decode";
import { SiteFooter } from "@/components/site/footer";
import { VercelAnalytics } from "@/components/site/vercel-analytics";
import { VisitCounter } from "@/components/site/visit-counter";
import { getSite, getStages } from "@/features/content/queries";
import { JsonLd, siteGraph } from "@/features/seo/json-ld";
import type { Locale } from "@/i18n/locale";
import { pages } from "@/i18n/pages";

/** What every public page has around it. */
export async function SiteShell({ locale, children }: { locale: Locale; children: ReactNode }) {
  const [site, stages] = await Promise.all([getSite(locale), getStages(locale)]);
  return (
    <>
      <a href="#main" className="sr-only z-50 bg-primary p-3 text-primary-foreground focus:not-sr-only focus:absolute">
        {pages[locale].skipLink}
      </a>
      {children}
      {locale === "de" && <StillLearning />}
      <SiteFooter site={site} locale={locale} />
      <VisitCounter />
      {/* Only the live site has the script, and only its visits should use up the monthly allowance */}
      {process.env.VERCEL_ENV === "production" && <VercelAnalytics />}
      <DecodeTitles />
      <JsonLd data={siteGraph(site, stages)} />
    </>
  );
}

/** At the end of every German page, because nobody who speaks German has checked the texts yet. */
function StillLearning() {
  return (
    <aside aria-label="Hinweis zur Übersetzung" className="room border-t">
      <div className="wrap flex flex-wrap items-center gap-x-8 gap-y-4 py-10">
        <div>
          <p className="font-display text-xl">Mein Deutsch lädt noch …</p>
          <div aria-hidden="true" className="loading-bar" style={{ "--done": 0.2 } as React.CSSProperties} />
        </div>
        <p className="max-w-[38rem]">
          Diese Seite wurde übersetzt, denn ich lerne die Sprache gerade erst. Fehler gefunden?{" "}
          <Link className="text-link" href="/de#contact">
            Sag mir gern Bescheid
          </Link>
          .
        </p>
      </div>
    </aside>
  );
}
