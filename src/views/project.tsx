import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { Markdown } from "@/components/site/markdown";
import { ReadingPage } from "@/components/site/reading-page";
import { getMovedSlug, getPosts, getProject } from "@/features/content/queries";
import { JsonLd, projectGraph } from "@/features/seo/json-ld";
import { latestRelease } from "@/features/github";
import { shareMetadata } from "@/features/seo/share";
import { type Locale, localPath } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
import { longDate } from "@/lib/dates";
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

  return (
    <ReadingPage
      title={project.title}
      lead={project.summary}
      cover={project.cover && !project.body.includes(project.cover.src) ? project.cover : null}
      locale={locale}
      path={project.hasGerman ? `/work/${project.slug}` : "/"}
      meta={
        <>
          <dl className="mt-10 grid max-w-[60rem] gap-x-12 gap-y-5 border-t pt-6 sm:grid-cols-2 lg:grid-cols-4">
            {facts.map(([term, value]) => (
              <div key={term}>
                <dt className="text-muted-foreground">{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 flex flex-wrap gap-7">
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
        </>
      }
    >
      <Markdown locale={locale}>{project.body}</Markdown>
      {posts.length > 0 && (
        <aside aria-labelledby="related" className="mt-20 border-t pt-10">
          <h2 id="related" className="text-heading">
            {text.postsAbout(project.title)}
          </h2>
          <ul className="mt-6 grid gap-6">
            {posts.map((post) => (
              <li key={post.slug}>
                <ItemLink className="text-link" locale={locale} lang={post.lang} path={`/blog/${post.slug}`}>
                  {post.title}
                </ItemLink>
                <span className="block text-muted-foreground">{longDate(post.publishedAt, locale)}</span>
              </li>
            ))}
          </ul>
        </aside>
      )}
      <JsonLd data={projectGraph(project, locale)} />
    </ReadingPage>
  );
}
