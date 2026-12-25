import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Markdown } from "@/components/site/markdown";
import { ReadingPage } from "@/components/site/reading-page";
import { getMovedSlug, getPosts, getProject, getProjects } from "@/features/content/queries";
import { JsonLd, projectGraph } from "@/features/seo/json-ld";
import { shareMetadata } from "@/features/seo/share";
import { longDate } from "@/lib/dates";

export async function generateStaticParams() {
  return (await getProjects()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const project = await getProject((await params).slug);
  if (!project) return {};
  return { title: project.title, description: project.summary, ...shareMetadata(`/work/${project.slug}`, project.title, project.summary) };
}

export default async function ProjectRoute({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) {
    const moved = await getMovedSlug("project", slug);
    if (moved) permanentRedirect(`/work/${moved}`);
    notFound();
  }
  const posts = (await getPosts()).filter((post) => post.project?.slug === project.slug);
  const facts = [
    ["Role", project.role],
    ["When", project.period],
    ["Built with", project.technologies.join(", ")],
  ].filter((fact): fact is [string, string] => Boolean(fact[1]));

  return (
    <ReadingPage
      title={project.title}
      lead={project.summary}
      meta={
        <>
          <dl className="mt-10 grid max-w-[60rem] gap-x-12 gap-y-5 border-t pt-6 sm:grid-cols-3">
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
                Code on GitHub
              </a>
            )}
            {project.liveUrl && (
              <a className="text-link" href={project.liveUrl} rel="noopener">
                Open the live site
              </a>
            )}
          </p>
        </>
      }
    >
      <Markdown>{project.body}</Markdown>
      {posts.length > 0 && (
        <aside aria-labelledby="related" className="mt-20 border-t pt-10">
          <h2 id="related" className="text-heading">
            Posts about {project.title}
          </h2>
          <ul className="mt-6 grid gap-6">
            {posts.map((post) => (
              <li key={post.slug}>
                <Link className="text-link" href={`/blog/${post.slug}`}>
                  {post.title}
                </Link>
                <span className="block text-muted-foreground">{longDate(post.publishedAt)}</span>
              </li>
            ))}
          </ul>
        </aside>
      )}
      <JsonLd data={projectGraph(project)} />
    </ReadingPage>
  );
}
