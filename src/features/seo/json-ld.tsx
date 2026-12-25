import type { Thing, WithContext } from "schema-dts";
import type { PostPage, ProjectPage, Site, Stage } from "@/features/content/queries";
import { siteUrl } from "@/lib/site-url";

/** `<` is escaped so content can never close the script element. */
export const serialise = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");

export function JsonLd({ data }: { data: WithContext<Thing> | { "@context": string; "@graph": unknown[] } }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serialise(data) }} />;
}

const personId = siteUrl("/#person");

export function siteGraph(site: Site, stages: Stage[]) {
  const employer = stages.find((s) => s.kind === "WORK" && s.state === "now")?.organisation;
  const schools = stages.filter((s) => s.kind === "EDUCATION" && s.state === "done");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": personId,
        name: site.name,
        jobTitle: site.role,
        description: site.bio,
        url: siteUrl("/"),
        image: siteUrl("/art/hero.webp"),
        homeLocation: { "@type": "Place", name: site.location },
        ...(employer && { worksFor: { "@type": "Organization", name: employer } }),
        ...(schools.length > 0 && { alumniOf: schools.map((s) => ({ "@type": "CollegeOrUniversity", name: s.organisation })) }),
        knowsAbout: ["TypeScript", "Next.js", "PostgreSQL", "AI agents", "Document redaction", "Privacy engineering"],
        sameAs: site.socials.map((s) => s.url),
      },
      { "@type": "WebSite", "@id": siteUrl("/#website"), url: siteUrl("/"), name: site.name, publisher: { "@id": personId } },
    ],
  };
}

const crumbs = (items: [name: string, path: string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: siteUrl(path) })),
});

export function profileGraph(site: Site) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "ProfilePage", name: `About ${site.name}`, url: siteUrl("/about"), mainEntity: { "@id": personId } },
      crumbs([
        ["Home", "/"],
        ["About", "/about"],
      ]),
    ],
  };
}

export function blogGraph(posts: PostPage[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: "Blog",
        url: siteUrl("/blog"),
        author: { "@id": personId },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: posts.map((post, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: post.title,
            url: siteUrl(`/blog/${post.slug}`),
          })),
        },
      },
      crumbs([
        ["Home", "/"],
        ["Blog", "/blog"],
      ]),
    ],
  };
}

export function projectGraph(project: ProjectPage) {
  const path = `/work/${project.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareSourceCode",
        name: project.title,
        description: project.summary,
        url: siteUrl(path),
        author: { "@id": personId },
        keywords: project.technologies.join(", "),
        ...(project.repoUrl && { codeRepository: project.repoUrl }),
      },
      crumbs([
        ["Home", "/"],
        [project.title, path],
      ]),
    ],
  };
}

export function postGraph(post: PostPage) {
  const path = `/blog/${post.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        headline: post.title,
        description: post.excerpt,
        datePublished: post.publishedAt,
        dateModified: post.updatedAt,
        url: siteUrl(path),
        mainEntityOfPage: siteUrl(path),
        image: siteUrl(`/og${path}`),
        author: { "@type": "Person", "@id": personId, name: "Nabeel Wasif", url: siteUrl("/") },
      },
      crumbs([
        ["Home", "/"],
        ["Blog", "/blog"],
        [post.title, path],
      ]),
    ],
  };
}
