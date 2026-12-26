import { getPosts, getProjects, getSite } from "@/features/content/queries";
import { pages } from "@/i18n/pages";
import { siteUrl } from "@/lib/site-url";

/** Everything on the site as Markdown, for AI assistants that read one file instead of many pages. */
export async function GET() {
  const [site, projects, posts] = await Promise.all([getSite(), getProjects(), getPosts()]);
  const page = (title: string, path: string, about: string, body: string) =>
    `# ${title}\n\nSource: ${siteUrl(path)}\n\n> ${about}\n\n${body}`;
  const text = [
    [`# ${site.name}`, pages.en.siteDescription, site.availability].filter(Boolean).join("\n\n"),
    ...projects.map((p) => page(p.title, `/work/${p.slug}`, p.summary, p.body)),
    ...posts.map((p) => page(p.title, `/blog/${p.slug}`, `${p.publishedAt.slice(0, 10)}. ${p.excerpt}`, p.body)),
  ].join("\n\n---\n\n");
  // Links inside posts are written without the domain
  return new Response(text.replace(/\]\(\//g, `](${siteUrl("/")}`) + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
