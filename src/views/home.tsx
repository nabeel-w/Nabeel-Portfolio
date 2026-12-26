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
import { type ProjectPage, getPosts, getProjects, getSite, getStages } from "@/features/content/queries";
import { shareMetadata } from "@/features/seo/share";
import { type Locale, localPath } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
import { longDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { ItemLink } from "./item-link";

/** Covers have different shapes. On phones they are cut shorter, so the section doesn't go on forever */
const frame = "overflow-hidden rounded-sm max-sm:aspect-2/1";
const picture =
  "max-sm:h-full max-sm:object-cover max-sm:object-[50%_20%] motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.02]";
/** Stretches a link over the nearest `relative` box. Other links in that box need `z-10` */
const wholeCard = "group-hover:text-accent-ink hover:underline after:absolute after:inset-0";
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
          <div className="relative wrap grid pt-[4.75rem] sm:pt-[5.75rem] md:min-h-[calc(min(82svh,48rem)+5.75rem)] md:grid-cols-[1.25fr_1fr]">
            <div className="relative z-10 pt-6 md:self-center md:py-6">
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
              sizes="(min-width: 768px) 24rem, 50vw"
              // He stands on the edge where the white room begins
              className="hero-figure mx-auto mt-6 h-[max(42svh,17rem)] w-auto self-end md:mt-0 md:h-[min(78svh,45rem)]"
            />
          </div>
        </HeroStage>

        <div className="room">
          <section id="work" aria-labelledby="work-title" className="wrap pt-20 pb-16 sm:pt-32 sm:pb-20">
            <h2 id="work-title" className="text-title">
              {text.work}
            </h2>
            {lead && (
              <article className="group relative mt-12 grid items-center gap-x-14 gap-y-6 lg:grid-cols-12">
                {lead.cover && (
                  <div className={cn(frame, "lg:col-span-7")}>
                    <CoverImage cover={lead.cover} sizes="(min-width: 1024px) 40rem, 92vw" className={picture} />
                  </div>
                )}
                <div className="lg:col-span-5">
                  <ProjectText project={lead} locale={locale} title="text-heading" />
                </div>
              </article>
            )}
            <ul className="mt-14 grid gap-x-14 gap-y-12 sm:mt-20 md:grid-cols-2">
              {others.map((project) => (
                <li key={project.slug} className="group relative">
                  {project.cover && (
                    <div className={cn(frame, "mb-6")}>
                      <CoverImage cover={project.cover} sizes="(min-width: 768px) 36rem, 92vw" className={picture} />
                    </div>
                  )}
                  <ProjectText project={project} locale={locale} title="text-2xl" muted />
                </li>
              ))}
            </ul>
          </section>

          {latest && (
            <section aria-labelledby="blog-title" className="wrap pb-20 sm:pb-32">
              <hr className="mb-16 sm:mb-20" />
              <h2 id="blog-title" className="text-title">
                {text.blog}
              </h2>
              <article className="group relative mt-12 grid items-center gap-x-14 gap-y-6 lg:grid-cols-12">
                <div className={cn(frame, "lg:order-2 lg:col-span-7")}>
                  {latest.cover && <CoverImage cover={latest.cover} sizes="(min-width: 1024px) 40rem, 92vw" className={picture} />}
                </div>
                <div className="lg:col-span-5">
                  <p className="text-muted-foreground">{text.latest(longDate(latest.publishedAt, locale))}</p>
                  <h3 className="mt-3 text-heading">
                    <ItemLink className={wholeCard} locale={locale} lang={latest.lang} path={`/blog/${latest.slug}`}>
                      <span className="decode">{latest.title}</span>
                    </ItemLink>
                  </h3>
                  <p className="mt-4">{latest.excerpt}</p>
                  <p className="mt-6">
                    <Link className="text-link z-10" href={localPath(latest.lang, `/blog/${latest.slug}`)}>
                      {text.readPost}
                      <span className="sr-only">: {latest.title}</span>
                    </Link>
                  </p>
                </div>
              </article>
              <ul className="mt-14 grid gap-x-14 gap-y-12 md:grid-cols-2">
                {older.slice(0, 2).map((post) => (
                  <li key={post.slug} className="group relative border-t pt-6">
                    <p className="text-muted-foreground">{longDate(post.publishedAt, locale)}</p>
                    <h3 className="mt-2 text-2xl">
                      <ItemLink className={wholeCard} locale={locale} lang={post.lang} path={`/blog/${post.slug}`}>
                        <span className="decode">{post.title}</span>
                      </ItemLink>
                    </h3>
                    <p className="mt-3 text-muted-foreground">{post.excerpt}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-14">
                <Link className="text-link" href={localPath(locale, "/blog")}>
                  {text.allPosts}
                </Link>
              </p>
            </section>
          )}
        </div>

        <Journey stages={stages} locale={locale} />

        <section id="contact" aria-labelledby="contact-title" className="wrap grid items-end gap-x-14 gap-y-10 pt-8 lg:grid-cols-2">
          <div className="pb-4 lg:pb-28">
            <h2 id="contact-title" className="text-title">
              {text.hello}
            </h2>
            <p className="mt-5 max-w-[34rem] text-lg text-pretty text-muted-foreground">{text.helloText}</p>
            {site.availability && <p className="mt-4 max-w-[34rem] text-lg text-accent-ink">{site.availability}</p>}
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
            sizes="(min-width: 480px) 30rem, 85vw"
            className="mx-auto mb-5 h-auto w-full max-w-[24rem] lg:max-w-[30rem]"
          />
        </section>
      </main>
    </>
  );
}

type ProjectTextProps = { project: ProjectPage; locale: Locale; title: string; muted?: boolean };

function ProjectText({ project, locale, title, muted }: ProjectTextProps) {
  const { slug, lang, summary, repoUrl } = project;
  const named = <span className="sr-only">: {project.title}</span>;
  return (
    <>
      <h3 className={title}>
        <ItemLink className={wholeCard} locale={locale} lang={lang} path={`/work/${slug}`}>
          <span className="decode">{project.title}</span>
        </ItemLink>
      </h3>
      <p className={cn("mt-3", muted && "text-muted-foreground")}>{summary}</p>
      <p className="mt-4 flex flex-wrap gap-x-7 gap-y-4">
        <Link className="text-link z-10" href={localPath(lang, `/work/${slug}`)}>
          {pages[locale].home.caseStudy}
          {named}
        </Link>
        {repoUrl && (
          <a className="text-link z-10" href={repoUrl} rel="noopener">
            GitHub
            {named}
          </a>
        )}
      </p>
    </>
  );
}
