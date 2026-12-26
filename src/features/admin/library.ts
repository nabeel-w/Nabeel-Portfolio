import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { SPAM } from "@/features/contact/spam";
import type { LibraryImage } from "./actions";

/** Newest first. The picker and the library page both use it. */
export async function getLibrary(db: PrismaClient): Promise<LibraryImage[]> {
  const rows = await db.asset.findMany({
    where: { status: "READY", kind: { not: "DOCUMENT" } },
    orderBy: { createdAt: "desc" },
    take: 300,
  });
  return rows.flatMap((a) =>
    a.url && a.width && a.height
      ? [
          {
            id: a.id,
            url: a.url,
            still: a.posterUrl,
            width: a.width,
            height: a.height,
            alt: a.alt,
            altGerman: a.altGerman ?? "",
            filename: a.filename,
          },
        ]
      : [],
  );
}

export type ImageUse = { title: string; href: string };

/** Everything that can show a picture, drafts and live versions alike. */
export const holders = {
  post: { id: true, slug: true, title: true, coverId: true, body: true, publishedBody: true, german: true, publishedGerman: true },
  project: { id: true, slug: true, title: true, coverId: true, body: true, german: true },
} as const;

/** Returns a function that says where one image is used. */
export async function findUses(db: PrismaClient): Promise<(image: { id: string; url: string | null }) => ImageUse[]> {
  const [posts, projects] = await Promise.all([
    db.post.findMany({ select: holders.post, orderBy: { createdAt: "desc" } }),
    db.project.findMany({ select: holders.project, orderBy: { order: "asc" } }),
  ]);
  const places = [
    ...posts.map((row) => ({ row, href: `/admin/posts/${row.id}` })),
    ...projects.map((row) => ({ row, href: `/admin/projects/${row.id}` })),
  ].map(({ row, href }) => ({ title: row.title, href, coverId: row.coverId, text: JSON.stringify(row) }));
  return ({ id, url }) =>
    places.filter((p) => p.coverId === id || (url && p.text.includes(url))).map(({ title, href }) => ({ title, href }));
}

export function postState(post: { status: string; publishedAt: Date | null }, now: Date): "Draft" | "Scheduled" | "Published" {
  if (post.status !== "PUBLISHED") return "Draft";
  return post.publishedAt && post.publishedAt > now ? "Scheduled" : "Published";
}

/** `source` is empty for normal messages, and a plain NOT would skip those. */
export const notSpam = [{ source: null }, { source: { not: { startsWith: SPAM } } }];
