import type { Metadata } from "next";
import { PageTitle, RowList } from "@/components/admin/page-title";
import { postState } from "@/features/admin/library";
import { longDate } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Posts" };

export default async function PostsPage() {
  const { db } = await requireAdmin();
  const now = new Date();
  const posts = await db.post.findMany({ orderBy: [{ publishedAt: { sort: "desc", nulls: "first" } }, { updatedAt: "desc" }] });
  return (
    <>
      <PageTitle title="Posts" add={{ href: "/admin/posts/new", label: "Write a post" }} />
      <RowList
        empty="No posts yet."
        rows={posts.map((p) => ({
          href: `/admin/posts/${p.id}`,
          title: p.title,
          note: p.publishedAt ? longDate(p.publishedAt.toISOString()) : "No date",
          state: postState(p, now),
        }))}
      />
    </>
  );
}
