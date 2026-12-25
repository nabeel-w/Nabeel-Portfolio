import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import * as fallback from "@/content/fallback";
import { posts as fallbackPosts } from "@/content/posts";
import { period } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { readingMinutes } from "@/lib/reading";
import { tags } from "./tags";

export type Site = { name: string; role: string; location: string | null; bio: string; socials: { label: string; url: string }[] };
export type ProjectCard = { slug: string; title: string; tagline: string; summary: string; technologies: string[] };
export type ProjectPage = ProjectCard & {
  body: string;
  role: string | null;
  period: string | null;
  stage: string;
  repoUrl: string | null;
  liveUrl: string | null;
  updatedAt: string | null;
};
export type PostPage = {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  publishedAt: string;
  updatedAt: string;
  minutes: number;
  project: { slug: string; title: string } | null;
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
const date = (value: string | null) => (value ? new Date(value) : null);
const techName = new Map(fallback.technologies.map((t) => [t.slug, t.name]));

export async function getSite(): Promise<Site> {
  "use cache";
  cacheLife("max");
  cacheTag(tags.site);
  const row = await getDb()?.siteSettings.findUnique({ where: { id: "site" } });
  if (!row) return fallback.site;
  return {
    name: row.name,
    role: row.role,
    location: row.location,
    bio: row.bio ?? fallback.site.bio,
    socials: socials.safeParse(row.socials).data ?? fallback.site.socials,
  };
}

function fallbackProjects(): ProjectPage[] {
  return fallback.projects.map((p) => ({
    ...p,
    technologies: p.technologies.map((slug) => techName.get(slug) ?? slug),
    period: period(date(p.startedAt), date(p.endedAt)),
    updatedAt: null,
  }));
}

export async function getProjects(): Promise<ProjectPage[]> {
  "use cache";
  cacheLife("max");
  cacheTag(tags.projects);
  const db = getDb();
  if (!db) return fallbackProjects();
  const rows = await db.project.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ order: "asc" }, { createdAt: "desc" }],
    include: { technologies: { orderBy: { order: "asc" }, include: { technology: true } } },
  });
  return rows.map((p) => ({
    slug: p.slug,
    title: p.title,
    tagline: p.tagline ?? "",
    summary: p.summary ?? "",
    body: p.body ?? "",
    role: p.role,
    period: period(p.startedAt, p.endedAt),
    stage: p.stage,
    repoUrl: p.repoUrl,
    liveUrl: p.liveUrl,
    technologies: p.technologies.map((t) => t.technology.name),
    updatedAt: p.updatedAt.toISOString(),
  }));
}

export async function getProject(slug: string): Promise<ProjectPage | null> {
  "use cache";
  cacheLife("max");
  cacheTag(tags.project(slug));
  return (await getProjects()).find((p) => p.slug === slug) ?? null;
}

export async function getStages(): Promise<Stage[]> {
  "use cache";
  cacheLife("max");
  cacheTag(tags.milestones);
  const rows =
    (await getDb()?.milestone.findMany({ where: { visible: true }, orderBy: { order: "asc" } })) ??
    fallback.milestones.map((m, i) => ({ ...m, id: String(i), startedAt: date(m.startedAt), endedAt: date(m.endedAt) }));
  return rows.map((m) => ({
    id: m.id,
    kind: m.kind,
    title: m.title,
    organisation: m.organisation ?? "",
    city: m.city ?? "",
    country: m.country ?? "",
    remote: m.remote,
    period: period(m.startedAt, m.endedAt),
    state: !m.startedAt ? "next" : m.endedAt ? "done" : "now",
  }));
}

/** Newest first. Refreshes hourly as well as on publish, so scheduled posts appear on time. */
export async function getPosts(): Promise<PostPage[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(tags.posts);
  const db = getDb();
  if (!db)
    return fallbackPosts.map((p) => ({
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      body: p.body,
      publishedAt: p.publishedAt,
      updatedAt: p.publishedAt,
      minutes: readingMinutes(p.body),
      project: fallback.projects.find((x) => x.slug === p.project) ?? null,
    }));
  const rows = await db.post.findMany({
    where: { status: "PUBLISHED", publishedBody: { not: null }, publishedAt: { lte: new Date() } },
    orderBy: { publishedAt: "desc" },
    include: { project: { select: { slug: true, title: true, status: true } } },
  });
  return rows.map((p) => ({
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt ?? "",
    body: p.publishedBody ?? "",
    publishedAt: p.publishedAt!.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    minutes: p.readingMinutes ?? readingMinutes(p.publishedBody ?? ""),
    project: p.project?.status === "PUBLISHED" ? { slug: p.project.slug, title: p.project.title } : null,
  }));
}

export async function getPost(slug: string): Promise<PostPage | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(tags.post(slug));
  return (await getPosts()).find((p) => p.slug === slug) ?? null;
}
