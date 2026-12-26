import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ReadingPage } from "@/components/site/reading-page";
import { getProjects, getSite, getStages } from "@/features/content/queries";
import { JsonLd, profileGraph } from "@/features/seo/json-ld";
import { shareMetadata } from "@/features/seo/share";
import { type Locale, localPath } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
import { cvFormat } from "@/lib/cv";
import { cn } from "@/lib/utils";
import { ItemLink } from "./item-link";

export function aboutMetadata(locale: Locale): Metadata {
  const { title, shareTitle, description } = pages[locale].about;
  return { title, description, ...shareMetadata({ locale, path: "/about", title: shareTitle, description }) };
}

/** Each heading is a question people ask, answered in a sentence or two from the same content as the rest of the site. */
export async function AboutView({ locale }: { locale: Locale }) {
  const text = pages[locale].about;
  const [site, projects, stages] = await Promise.all([getSite(locale), getProjects(locale), getStages(locale)]);
  const now = stages.filter((s) => s.state === "now");
  const next = stages.filter((s) => s.state === "next");
  const done = stages.filter((s) => s.state === "done");
  const tools = [...new Set(projects.flatMap((p) => p.technologies))];

  return (
    <ReadingPage
      title={text.title}
      lead={[site.role, site.location].filter(Boolean).join(", ")}
      locale={locale}
      here="/about"
      // Beside the text on wide screens, above it on the others. The browser only loads the one it shows
      meta={<Portrait alt={text.portraitAlt} className="mt-8 h-64 xl:hidden" />}
      side={<Portrait alt={text.portraitAlt} className="mx-auto h-auto w-full max-xl:hidden" />}
    >
      <div className="prose-room">
        <h2>{text.who}</h2>
        <p>{site.bio}</p>

        {now.length > 0 && (
          <>
            <h2>{text.now}</h2>
            {now.map((s) => (
              <p key={s.id}>{text.job(s.title, s.organisation, s.remote, s.period)}</p>
            ))}
          </>
        )}

        {next.length > 0 && (
          <>
            <h2>{text.next}</h2>
            {next.map((s) => (
              <p key={s.id}>{text.move(s.title, s.organisation, [s.city, s.country].filter(Boolean).join(", "))}</p>
            ))}
          </>
        )}

        <h2>{text.built}</h2>
        <ul>
          {projects.map((p) => (
            <li key={p.slug}>
              <ItemLink locale={locale} lang={p.lang} path={`/work/${p.slug}`}>
                {p.title}
              </ItemLink>
              : {p.summary}
            </li>
          ))}
        </ul>

        {tools.length > 0 && (
          <>
            <h2>{text.tools}</h2>
            <p>
              {new Intl.ListFormat(locale === "de" ? "de-DE" : "en-GB").format(tools)}. {text.toolsNote}
            </p>
          </>
        )}

        {done.length > 0 && (
          <>
            <h2>{text.before}</h2>
            <ul>
              {done.map((s) => (
                <li key={s.id}>
                  {s.title}, {s.organisation}
                  {s.period && ` (${s.period})`}
                </li>
              ))}
            </ul>
          </>
        )}

        <h2>{text.reach}</h2>
        <p>
          {text.through} <Link href={localPath(locale, "/#contact")}>{text.form}</Link>
          {site.socials.map((s) => (
            <span key={s.url}>
              , {text.on}{" "}
              <a href={s.url} rel="me noopener">
                {s.label}
              </a>
            </span>
          ))}
          .
        </p>
        {site.cvUrl && (
          <p>
            <a href={site.cvUrl} rel="noopener">
              {text.cv}
              {cvFormat(site.cvUrl) && ` (${cvFormat(site.cvUrl)})`}
            </a>
          </p>
        )}
      </div>
      <JsonLd data={profileGraph(site, locale)} />
    </ReadingPage>
  );
}

const Portrait = ({ alt, className }: { alt: string; className: string }) => (
  <Image src="/art/wave.webp" alt={alt} width={221} height={474} quality={85} sizes="15rem" className={cn("w-auto", className)} />
);
