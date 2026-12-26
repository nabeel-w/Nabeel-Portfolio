import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { CoverImage } from "@/components/site/cover-image";
import { Markdown } from "@/components/site/markdown";
import { ReadingPage } from "@/components/site/reading-page";
import { getMovedSlug, getPosts, getProject, getProjects } from "@/features/content/queries";
import { JsonLd, projectGraph } from "@/features/seo/json-ld";
import { latestRelease } from "@/features/github";
import { shareMetadata } from "@/features/seo/share";
import { type Locale, localPath } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
import { longDate } from "@/lib/dates";
import { mainHeadings } from "@/lib/headings";
import { ItemLink } from "./item-link";

export async function projectMetadata(slug: string, locale: Locale): Promise<Metadata> {
  const project = await getProject(slug, locale);
  if (!project) return {};
  const { title, summary: description } = project;
  return {
    title,
    description,
    ...shareMetadata({ locale, path: `/work/${project.slug}`, title, description, both: project.hasGerman }),
  };
}

export async function ProjectView({ slug, locale }: { slug: string; locale: Locale }) {
  const text = pages[locale].work;
  const project = await getProject(slug, locale);
  if (!project) {
    const moved = await getMovedSlug("project", slug);
    if (moved) permanentRedirect(localPath(locale, `/work/${moved}`));
    notFound();
  }
  // Not translated yet, so the English one has to do
  if (project.lang !== locale) redirect(`/work/${project.slug}`);
  const posts = (await getPosts(locale)).filter((post) => post.project?.slug === project.slug);
  const release = project.repoUrl ? await latestRelease(project.repoUrl) : null;
  const facts = [
    [text.role, project.role],
    [text.when, project.period],
    [text.builtWith, project.technologies.join(", ")],
    [text.release, release && `${release.version}, ${longDate(release.publishedAt, locale)}`],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));

  const projects = await getProjects(locale);
  const next = projects[(projects.findIndex((p) => p.slug === project.slug) + 1) % projects.length];

  return (
    <ReadingPage
      title={project.title}
      lead={project.summary}
      cover={project.cover && !project.body.includes(project.cover.src) ? project.cover : null}
      locale={locale}
      here={`/work/${project.slug}`}
      path={project.hasGerman ? undefined : "/"}
      contents={mainHeadings(project.body)}
      contentsTitle={text.onThisPage}
      meta={
        <>
          <dl className="mt-10 grid max-w-[52rem] gap-x-12 gap-y-5 border-t pt-6 sm:grid-cols-2">
            {facts.map(([term, value]) => (
              <div key={term}>
                <dt className="text-muted-foreground">{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {(project.repoUrl || project.liveUrl) && (
            <p className="mt-8 flex flex-wrap gap-x-7 gap-y-4">
              {project.repoUrl && (
                <a className="text-link" href={project.repoUrl} rel="noopener">
                  {text.code}
                </a>
              )}
              {project.liveUrl && (
                <a className="text-link" href={project.liveUrl} rel="noopener">
                  {text.live}
                </a>
              )}
            </p>
          )}
        </>
      }
      side={
        posts.length > 0 && (
          <aside aria-labelledby="related" className="max-xl:mt-16 max-xl:border-t max-xl:pt-10">
            <h2 id="related" className="text-heading xl:text-xl">
              {text.postsAbout(project.title)}
            </h2>
            <ul className="mt-6 grid gap-6 xl:mt-4 xl:gap-4">
              {posts.map((post) => (
                <li key={post.slug}>
                  <ItemLink className="text-link" locale={locale} lang={post.lang} path={`/blog/${post.slug}`}>
                    {post.title}
                  </ItemLink>
                  <span className="block text-base text-muted-foreground">{longDate(post.publishedAt, locale)}</span>
                </li>
              ))}
            </ul>
          </aside>
        )
      }
      after={
        <nav aria-label={text.all} className="mt-20 border-t pt-10">
          {next.slug !== project.slug && (
            <div className="group relative grid items-center gap-x-10 gap-y-5 sm:grid-cols-[18rem_1fr]">
              {next.cover && (
                <div className="overflow-hidden rounded-sm">
                  <CoverImage
                    cover={next.cover}
                    sizes="(min-width: 640px) 18rem, 92vw"
                    className="motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.02]"
                  />
                </div>
              )}
              <p>
                <span className="block text-muted-foreground">{text.next}</span>
                <ItemLink
                  className="font-display text-heading group-hover:text-accent-ink after:absolute after:inset-0 hover:underline"
                  locale={locale}
                  lang={next.lang}
                  path={`/work/${next.slug}`}
                >
                  {next.title}
                </ItemLink>
              </p>
            </div>
          )}
          <p className="mt-10">
            <Link className="text-link" href={localPath(locale, "/#work")}>
              {text.all}
            </Link>
          </p>
        </nav>
      }
    >
      <Markdown locale={locale}>{project.body}</Markdown>
      <JsonLd data={projectGraph(project, locale)} />
    </ReadingPage>
  );
}
