import { ProfileLink } from "@/components/site/profile-link";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ContactForm } from "@/components/site/contact-form";
import { CoverImage } from "@/components/site/cover-image";
import { SiteHeader } from "@/components/site/header";
import { HeroStage } from "@/components/site/hero-stage";
import { Journey } from "@/components/site/journey";
import { Splash } from "@/components/site/splash";
import { buttonVariants } from "@/components/ui/button";
import { getPosts, getProjects, getSite, getStages } from "@/features/content/queries";
import { shareMetadata } from "@/features/seo/share";
import { type Locale, localPath } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
import { longDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { ItemLink } from "./item-link";

const cta = cn(buttonVariants(), "font-display h-13 px-7 pt-1 text-lg");

export const homeMetadata = (locale: Locale): Metadata =>
  shareMetadata({ locale, path: "/", title: pages[locale].siteTitle, description: pages[locale].home.description });

export async function HomeView({ locale }: { locale: Locale }) {
  const text = pages[locale].home;
  const [site, projects, posts, stages] = await Promise.all([getSite(locale), getProjects(locale), getPosts(locale), getStages(locale)]);
  const [lead, ...others] = projects;
  const [latest, ...older] = posts;

  return (
    <>
      <Splash />
      {/* Lies over the hero so the rain falls behind it, while staying outside the main content */}
      <div className="absolute inset-x-0 top-0 z-20">
        <SiteHeader locale={locale} />
      </div>
      <main id="main">
        <HeroStage>
          <div className="relative wrap grid pt-[4.75rem] sm:pt-[5.75rem] md:min-h-[calc(min(82svh,48rem)+5.75rem)] md:grid-cols-[1.25fr_1fr] md:items-center">
            <div className="relative z-10 pt-8 md:py-6">
              <h1 id="hero-title" className="text-hero">
                {text.headline}
                <span className="cursor" aria-hidden="true" />
              </h1>
              <p className="mt-6 max-w-[34rem] text-lg text-muted-foreground">{text.intro(site.name)}</p>
              <Link href="#work" className={cn(cta, "mt-9")}>
                {text.seeWork}
              </Link>
            </div>
            <Image
              src="/art/hero.webp"
              alt={text.heroAlt}
              width={691}
              height={1400}
              preload
              fetchPriority="high"
              quality={85}
              sizes="(min-width: 768px) 24rem, 60vw"
              className="hero-figure mx-auto mt-6 h-[58svh] w-auto md:mt-0 md:h-[min(78svh,45rem)]"
            />
          </div>
        </HeroStage>

        <div className="room">
          <section id="work" aria-labelledby="work-title" className="wrap py-24 sm:py-32">
            <h2 id="work-title" className="text-title">
              {text.work}
            </h2>
            {lead && (
              <article className="mt-12 grid items-center gap-x-14 gap-y-8 lg:grid-cols-[1.35fr_1fr]">
                {lead.cover && <CoverImage cover={lead.cover} sizes="(min-width: 1024px) 42rem, 92vw" className="rounded-sm" />}
                <div>
                  <h3 className="text-heading">{lead.title}</h3>
                  <p className="mt-4">{lead.summary}</p>
                  <p className="mt-6 flex flex-wrap gap-x-7 gap-y-4">
                    <span>
                      <ItemLink className="text-link" locale={locale} lang={lead.lang} path={`/work/${lead.slug}`}>
                        {text.caseStudy}
                        <span className="sr-only">: {lead.title}</span>
                      </ItemLink>
                    </span>
                    {lead.repoUrl && (
                      <a className="text-link" href={lead.repoUrl} rel="noopener">
                        {text.onGitHub(lead.title)}
                      </a>
                    )}
                  </p>
                </div>
              </article>
            )}
            <ul className="mt-20 grid gap-x-14 gap-y-12 md:grid-cols-2">
              {others.map((project) => (
                <li key={project.slug}>
                  {project.cover && <CoverImage cover={project.cover} sizes="(min-width: 768px) 36rem, 92vw" className="mb-6 rounded-sm" />}
                  <h3 className="text-2xl">
                    <ItemLink className="decode hover:underline" locale={locale} lang={project.lang} path={`/work/${project.slug}`}>
                      {project.title}
                    </ItemLink>
                  </h3>
                  <p className="mt-3 text-muted-foreground">{project.summary}</p>
                  {project.repoUrl && (
                    <p className="mt-4">
                      <a className="text-link" href={project.repoUrl} rel="noopener">
                        {text.onGitHub(project.title)}
                      </a>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>

          {latest && (
            <section aria-labelledby="blog-title" className="wrap border-t py-24 sm:py-32">
              <h2 id="blog-title" className="text-title">
                {text.blog}
              </h2>
              <article className="mt-12 grid items-center gap-x-14 gap-y-8 lg:grid-cols-[1fr_1.35fr]">
                <div className="lg:order-2">
                  {latest.cover && <CoverImage cover={latest.cover} sizes="(min-width: 1024px) 42rem, 92vw" className="rounded-sm" />}
                </div>
                <div>
                  <p className="text-muted-foreground">{text.latest(longDate(latest.publishedAt, locale))}</p>
                  <h3 className="mt-3 text-heading">
                    <ItemLink className="decode hover:underline" locale={locale} lang={latest.lang} path={`/blog/${latest.slug}`}>
                      {latest.title}
                    </ItemLink>
                  </h3>
                  <p className="mt-4">{latest.excerpt}</p>
                  <p className="mt-6">
                    <Link className="text-link" href={localPath(latest.lang, `/blog/${latest.slug}`)}>
                      {text.readPost}
                      <span className="sr-only">: {latest.title}</span>
                    </Link>
                  </p>
                </div>
              </article>
              <ul className="mt-20 grid gap-x-14 gap-y-12 md:grid-cols-2">
                {older.slice(0, 2).map((post) => (
                  <li key={post.slug} className="border-t pt-6">
                    <p className="text-muted-foreground">{longDate(post.publishedAt, locale)}</p>
                    <h3 className="mt-2 text-2xl">
                      <ItemLink className="decode hover:underline" locale={locale} lang={post.lang} path={`/blog/${post.slug}`}>
                        {post.title}
                      </ItemLink>
                    </h3>
                    <p className="mt-3 text-muted-foreground">{post.excerpt}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <Journey stages={stages} locale={locale} />

        <section id="contact" aria-labelledby="contact-title" className="wrap grid items-end gap-x-14 gap-y-10 pt-8 md:grid-cols-2">
          <div className="pb-4 md:pb-28">
            <h2 id="contact-title" className="text-title">
              {text.hello}
            </h2>
            <p className="mt-5 max-w-[30rem] text-lg text-muted-foreground">{text.helloText}</p>
            {site.availability && <p className="mt-4 max-w-[30rem] text-lg text-accent-ink">{site.availability}</p>}
            <div className="mt-9">
              <ContactForm />
            </div>
            <p className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-muted-foreground">
              {text.findMe}
              {site.socials.map((s) => (
                <ProfileLink key={s.url} {...s} className="text-foreground" />
              ))}
            </p>
          </div>
          <Image
            src="/art/guitar.webp"
            alt={text.guitarAlt}
            width={972}
            height={1000}
            quality={85}
            sizes="(min-width: 768px) 32rem, 85vw"
            className="mx-auto h-auto w-full max-w-[30rem]"
          />
        </section>
      </main>
    </>
  );
}
