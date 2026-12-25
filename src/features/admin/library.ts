import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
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

export function postState(post: { status: string; publishedAt: Date | null }, now: Date): "Draft" | "Scheduled" | "Published" {
  if (post.status !== "PUBLISHED") return "Draft";
  return post.publishedAt && post.publishedAt > now ? "Scheduled" : "Published";
}
