import { PrismaNeon } from "@prisma/adapter-neon";
import { config } from "dotenv";
import * as content from "../src/content/fallback";
import { posts, series } from "../src/content/posts";
import { slugify } from "../src/lib/slug";
import { readingMinutes } from "../src/lib/reading";
import { PrismaClient } from "../src/generated/prisma/client";

config({ path: [".env.local", ".env"], quiet: true });

const date = (value: string | null) => (value ? new Date(value) : null);

/** Fills an empty database. Existing rows are left alone, so edits made in the admin survive. */
async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  const db = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });

  await db.siteSettings.upsert({ where: { id: "site" }, update: {}, create: { id: "site", ...content.site } });

  for (const [order, tech] of content.technologies.entries())
    await db.technology.upsert({ where: { slug: tech.slug }, update: {}, create: { ...tech, order } });

  for (const image of content.images)
    await db.asset.upsert({
      where: { provider_providerKey: { provider: "vercel-blob", providerKey: image.key } },
      update: {},
      create: {
        kind: image.still ? "GIF" : "IMAGE",
        provider: "vercel-blob",
        providerKey: image.key,
        status: "READY",
        url: `/media/${image.key}`,
        posterUrl: image.still && `/media/${image.still}`,
        filename: image.key.split("/").at(-1)!,
        mimeType: "image/webp",
        width: image.width,
        height: image.height,
        alt: image.alt,
      },
    });
  const cover = (image: content.SeedImage | null) =>
    image ? { connect: { provider_providerKey: { provider: "vercel-blob", providerKey: image.key } } } : undefined;

  for (const [order, { technologies, cover: image, startedAt, endedAt, ...project }] of content.projects.entries())
    await db.project.upsert({
      where: { slug: project.slug },
      update: {},
      create: {
        ...project,
        cover: cover(image),
        order,
        featured: order === 0,
        startedAt: date(startedAt),
        endedAt: date(endedAt),
        status: "PUBLISHED",
        publishedAt: new Date(),
        technologies: { create: technologies.map((slug, i) => ({ order: i, technology: { connect: { slug } } })) },
      },
    });

  await db.series.upsert({ where: { slug: series.slug }, update: {}, create: series });
  for (const { project, publishedAt, body, topics, cover: image, ...post } of posts)
    await db.post.upsert({
      where: { slug: post.slug },
      update: {},
      create: {
        ...post,
        cover: cover(image),
        body,
        publishedBody: body,
        readingMinutes: readingMinutes(body),
        status: "PUBLISHED",
        publishedAt: new Date(publishedAt),
        project: { connect: { slug: project } },
        series: { connect: { slug: series.slug } },
        tags: {
          create: topics.map((name, order) => ({
            order,
            tag: { connectOrCreate: { where: { slug: slugify(name) }, create: { name, slug: slugify(name) } } },
          })),
        },
      },
    });

  if ((await db.milestone.count()) === 0)
    await db.milestone.createMany({
      data: content.milestones.map((m, order) => ({ ...m, order, startedAt: date(m.startedAt), endedAt: date(m.endedAt) })),
    });

  console.log({
    projects: await db.project.count(),
    posts: await db.post.count(),
    technologies: await db.technology.count(),
    milestones: await db.milestone.count(),
  });
  await db.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
