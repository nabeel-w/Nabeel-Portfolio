import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import * as fallback from "@/content/fallback";
import * as germanContent from "@/content/german";
import { posts as fallbackPosts, series as fallbackSeries } from "@/content/posts";
import { slugify } from "@/lib/slug";
import { mediaUrl } from "@/features/media/storage";
import type { Locale } from "@/i18n/locale";
import { period } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { readingMinutes } from "@/lib/reading";
import { isComplete, needed, postGerman, projectGerman, siteGerman, stageGerman } from "./german";
import { tags } from "./tags";

/** `still` replaces an animation for people who prefer reduced motion. */
export type Cover = { src: string; width: number; height: number; alt: string; still: string | null; blur: string | null };
export type Site = {
  name: string;
  role: string;
  location: string | null;
  bio: string;
  /** What work the owner is open to, when they want to say so */
  availability: string | null;
  cvUrl: string | null;
  socials: { label: string; url: string }[];
};
export type ProjectCard = { slug: string; title: string; tagline: string; summary: string; technologies: string[] };
/** `lang` is the language of the text you got. On German pages it stays "en" until a German version exists. */
type Translated = { lang: Locale; hasGerman: boolean };
export type ProjectPage = ProjectCard &
  Translated & {
    body: string;
    role: string | null;
    period: string | null;
    stage: string;
    repoUrl: string | null;
    liveUrl: string | null;
    cover: Cover | null;
    updatedAt: string | null;
  };
export type PostPage = Translated & {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  publishedAt: string;
  updatedAt: string;
  minutes: number;
  cover: Cover | null;
  project: { slug: string; title: string; lang: Locale } | null;
  topics: { slug: string; name: string }[];
  series: { slug: string; title: string; order: number | null } | null;
};
export type Stage = {
  id: string;
  kind: string;
  title: string;
  organisation: string;
  city: string;
  country: string;
  remote: boolean;
  period: string | null;
  state: "next" | "now" | "done";
};

const socials = z.array(z.object({ label: z.string(), url: z.url() }));
const coverSelect = {
  select: { url: true, width: true, height: true, alt: true, altGerman: true, posterUrl: true, blurDataUrl: true, status: true },
} as const;

type CoverRow = {
  url: string | null;
  width: number | null;
  height: number | null;
  alt: string;
  altGerman: string | null;
  posterUrl: string | null;
  blurDataUrl: string | null;
  status: string;
};
const toCover = (row: CoverRow | null, locale: Locale): Cover | null =>
  row?.status === "READY" && row.url && row.width && row.height
    ? {
        src: row.url,
        width: row.width,
        height: row.height,
        alt: (locale === "de" && row.altGerman) || row.alt,
        still: row.posterUrl,
        blur: row.blurDataUrl,
      }
    : null;
const seedCover = (image: fallback.SeedImage | null, locale: Locale): Cover | null =>
  image && {
    src: mediaUrl(image.key),
    width: image.width,
    height: image.height,
    alt: (locale === "de" && germanContent.imageAlts[image.key]) || image.alt,
    still: image.still && mediaUrl(image.still),
    blur: null,
  };

/** Lays the filled-in German fields over the English ones. Empty ones stay English. */
function overlay<T extends object>(english: T, german: Partial<Record<keyof T, string>> | null | undefined): T {
  const filled = Object.entries(german ?? {}).filter(([, value]) => typeof value === "string" && value.trim());
  return { ...english, ...Object.fromEntries(filled) };
}

function inLocale<T extends object>(locale: Locale, english: T, german: Partial<Record<keyof T, string>> | null): T & Translated {
  const lang = locale === "de" && german ? "de" : "en";
  return { ...(lang === "de" ? overlay(english, german) : english), lang, hasGerman: german !== null };
}

const germanPost = (value: unknown) => {
  const { data } = postGerman.safeParse(value);
  return data && isComplete(data, needed.post) ? data : null;
};
const germanProject = (value: unknown) => {
  const { data } = projectGerman.safeParse(value);
  return data && isComplete(data, needed.project) ? data : null;
};

const date = (value: string | null) => (value ? new Date(value) : null);
const techName = new Map(fallback.technologies.map((t) => [t.slug, t.name]));

export async function getSite(locale: Locale = "en"): Promise<Site> {
  "use cache";
  cacheLife("max");
  cacheTag(tags.site);
  const row = await getDb()?.siteSettings.findUnique({ where: { id: "site" } });
  const english = row
    ? {
        name: row.name,
        role: row.role,
        location: row.location,
        bio: row.bio ?? fallback.site.bio,
        availability: row.availability,
        cvUrl: row.cvUrl,
        socials: socials.safeParse(row.socials).data ?? fallback.site.socials,
      }
    : fallback.site;
  if (locale === "en") return english;
  return overlay(english, row ? siteGerman.safeParse(row.german).data : germanContent.site);
}

function fallbackProjects(locale: Locale): ProjectPage[] {
  return fallback.projects.map((p) => ({
    ...inLocale(locale, p, germanContent.projects[p.slug] ?? null),
    cover: seedCover(p.cover, locale),
    technologies: p.technologies.map((slug) => techName.get(slug) ?? slug),
    period: period(date(p.startedAt), date(p.endedAt), locale),
    updatedAt: null,
  }));
}

export async function getProjects(locale: Locale = "en"): Promise<ProjectPage[]> {
  "use cache";
  cacheLife("max");
  cacheTag(tags.projects);
  const db = getDb();
  if (!db) return fallbackProjects(locale);
  const rows = await db.project.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    include: { cover: coverSelect, technologies: { orderBy: { order: "asc" }, include: { technology: true } } },
  });
  return rows.map((p) => ({
    slug: p.slug,
    ...inLocale(
      locale,
      { title: p.title, tagline: p.tagline ?? "", summary: p.summary ?? "", body: p.body ?? "", role: p.role },
      germanProject(p.german),
    ),
    period: period(p.startedAt, p.endedAt, locale),
    stage: p.stage,
    repoUrl: p.repoUrl,
    liveUrl: p.liveUrl,
    cover: toCover(p.cover, locale),
    technologies: p.technologies.map((t) => t.technology.name),
    updatedAt: p.updatedAt.toISOString(),
  }));
}

export async function getProject(slug: string, locale: Locale = "en"): Promise<ProjectPage | null> {
  "use cache";
  cacheLife("max");
  cacheTag(tags.project(slug));
  return (await getProjects(locale)).find((p) => p.slug === slug) ?? null;
}

export async function getStages(locale: Locale = "en"): Promise<Stage[]> {
  "use cache";
  cacheLife("max");
  cacheTag(tags.milestones);
  const rows =
    (await getDb()?.milestone.findMany({ where: { visible: true }, orderBy: { order: "asc" } })) ??
    fallback.milestones.map((m, i) => ({
      ...m,
      id: String(i),
      german: germanContent.stages[m.organisation] ?? null,
      startedAt: date(m.startedAt),
      endedAt: date(m.endedAt),
    }));
  return rows.map((m) => ({
    id: m.id,
    kind: m.kind,
    organisation: m.organisation ?? "",
    ...overlay(
      { title: m.title, city: m.city ?? "", country: m.country ?? "" },
      locale === "de" ? stageGerman.safeParse(m.german).data : null,
    ),
    remote: m.remote,
    period: period(m.startedAt, m.endedAt, locale),
    state: !m.startedAt ? "next" : m.endedAt ? "done" : "now",
  }));
}

const projectLink = (project: { slug: string; title: string }, locale: Locale, german: { title: string } | null) => {
  const { slug, title, lang } = inLocale(locale, { slug: project.slug, title: project.title }, german && { title: german.title });
  return { slug, title, lang };
};

/** Newest first. Refreshes hourly as well as on publish, so scheduled posts appear on time. */
export async function getPosts(locale: Locale = "en"): Promise<PostPage[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(tags.posts);
  const db = getDb();
  if (!db)
    return fallbackPosts.map((p) => {
      const text = inLocale(locale, { title: p.title, excerpt: p.excerpt, body: p.body }, germanContent.posts[p.slug] ?? null);
      const project = fallback.projects.find((x) => x.slug === p.project);
      return {
        ...text,
        slug: p.slug,
        publishedAt: p.publishedAt,
        updatedAt: p.publishedAt,
        minutes: readingMinutes(text.body),
        cover: seedCover(p.cover, locale),
        project: project ? projectLink(project, locale, germanContent.projects[project.slug] ?? null) : null,
        topics: p.topics.map((name) => ({ slug: slugify(name), name })),
        series: { slug: fallbackSeries.slug, title: fallbackSeries.title, order: p.seriesOrder },
      };
    });
  const rows = await db.post.findMany({
    where: { status: "PUBLISHED", publishedBody: { not: null }, publishedAt: { lte: new Date() } },
    orderBy: { publishedAt: "desc" },
    include: {
      cover: coverSelect,
      project: { select: { slug: true, title: true, status: true, german: true } },
      series: { select: { slug: true, title: true } },
      tags: { orderBy: { order: "asc" }, select: { tag: { select: { slug: true, name: true } } } },
    },
  });
  return rows.map((p) => {
    const text = inLocale(locale, { title: p.title, excerpt: p.excerpt ?? "", body: p.publishedBody ?? "" }, germanPost(p.publishedGerman));
    return {
      ...text,
      slug: p.slug,
      publishedAt: p.publishedAt!.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      cover: toCover(p.cover, locale),
      minutes: readingMinutes(text.body),
      project: p.project?.status === "PUBLISHED" ? projectLink(p.project, locale, germanProject(p.project.german)) : null,
      topics: p.tags.map(({ tag }) => tag),
      series: p.series && { ...p.series, order: p.seriesOrder },
    };
  });
}

export async function getPost(slug: string, locale: Locale = "en"): Promise<PostPage | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(tags.post(slug));
  return (await getPosts(locale)).find((p) => p.slug === slug) ?? null;
}

/** Where a page went after its address changed, or null. */
export async function getMovedSlug(kind: "post" | "project", slug: string): Promise<string | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(kind === "post" ? tags.posts : tags.projects);
  const db = getDb();
  if (!db) return null;
  const where = { status: "PUBLISHED" as const, previousSlugs: { has: slug } };
  const row = kind === "post" ? await db.post.findFirst({ where }) : await db.project.findFirst({ where });
  return row?.slug ?? null;
}
