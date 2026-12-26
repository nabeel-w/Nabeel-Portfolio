import { getPosts, getProjects, getSite, getStages } from "@/features/content/queries";
import { pages } from "@/i18n/pages";
import { siteUrl } from "@/lib/site-url";

/** Plain facts for AI assistants, generated from the same content as the pages. */
export async function GET() {
  const [site, projects, posts, stages] = await Promise.all([getSite(), getProjects(), getPosts(), getStages()]);
  const text = `# ${site.name}

> ${pages.en.siteDescription}
${site.availability ? `\n${site.availability}\n` : ""}
Everything in one file: ${siteUrl("/llms-full.txt")}
German version of the site: ${siteUrl("/de")}

## Projects
${projects.map((p) => `- [${p.title}](${siteUrl(`/work/${p.slug}`)}): ${p.summary}`).join("\n")}

## Blog
${posts.map((p) => `- [${p.title}](${siteUrl(`/blog/${p.slug}`)}): ${p.excerpt}`).join("\n")}

## Experience and education
${stages.map((s) => `- ${s.title}, ${s.organisation} (${s.period ?? "upcoming"})`).join("\n")}

## Profiles
${site.socials.map((s) => `- [${s.label}](${s.url})`).join("\n")}
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
