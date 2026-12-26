import type { Thing, WithContext } from "schema-dts";
import type { PostPage, ProjectPage, Site, Stage } from "@/features/content/queries";
import { type Locale, localPath } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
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
        description: pages.en.siteDescription,
        url: siteUrl("/"),
        image: siteUrl("/art/hero.webp"),
        homeLocation: { "@type": "Place", name: site.location },
        ...(employer && { worksFor: { "@type": "Organization", name: employer } }),
        ...(schools.length > 0 && { alumniOf: schools.map((s) => ({ "@type": "CollegeOrUniversity", name: s.organisation })) }),
        knowsAbout: ["TypeScript", "Next.js", "PostgreSQL", "AI agents", "Document redaction", "Privacy engineering"],
        sameAs: site.socials.map((s) => s.url),
      },
      {
        "@type": "WebSite",
        "@id": siteUrl("/#website"),
        url: siteUrl("/"),
        name: site.name,
        inLanguage: ["en", "de"],
        publisher: { "@id": personId },
      },
    ],
  };
}

const localUrl = (locale: Locale, path: string) => siteUrl(localPath(locale, path));

/** The way from the start page to this one. */
const crumbs = (locale: Locale, ...items: [name: string, path: string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [[locale === "de" ? "Startseite" : "Home", "/"] as const, ...items].map(([name, path], i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: localUrl(locale, path),
  })),
});

export function profileGraph(site: Site, locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        name: pages[locale].about.shareTitle,
        url: localUrl(locale, "/about"),
        inLanguage: locale,
        mainEntity: { "@id": personId },
      },
      crumbs(locale, [pages[locale].about.title, "/about"]),
    ],
  };
}

export function blogGraph(posts: PostPage[], locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: "Blog",
        url: localUrl(locale, "/blog"),
        inLanguage: locale,
        author: { "@id": personId },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: posts.map((post, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: post.title,
            url: localUrl(post.lang, `/blog/${post.slug}`),
          })),
        },
      },
      crumbs(locale, ["Blog", "/blog"]),
    ],
  };
}

export function projectGraph(project: ProjectPage, locale: Locale) {
  const path = `/work/${project.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareSourceCode",
        name: project.title,
        description: project.summary,
        url: localUrl(locale, path),
        inLanguage: locale,
        author: { "@id": personId },
        keywords: project.technologies.join(", "),
        ...(project.repoUrl && { codeRepository: project.repoUrl }),
      },
      crumbs(locale, [project.title, path]),
    ],
  };
}

export function postGraph(post: PostPage, locale: Locale) {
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
        url: localUrl(locale, path),
        inLanguage: locale,
        mainEntityOfPage: localUrl(locale, path),
        image: siteUrl(`/og${localPath(locale, path)}`),
        ...(post.topics.length > 0 && { keywords: post.topics.map((t) => t.name).join(", ") }),
        ...(post.series && {
          isPartOf: { "@type": "CreativeWorkSeries", name: post.series.title },
          position: post.series.order ?? undefined,
        }),
        author: { "@type": "Person", "@id": personId, name: "Nabeel Wasif", url: siteUrl("/") },
      },
      crumbs(locale, ["Blog", "/blog"], [post.title, path]),
    ],
  };
}
