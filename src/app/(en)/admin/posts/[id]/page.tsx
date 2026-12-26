import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeleteButton } from "@/components/admin/form";
import { PageTitle } from "@/components/admin/page-title";
import { Button } from "@/components/ui/button";
import { deletePost, restoreRevision } from "@/features/admin/actions";
import { getLibrary } from "@/features/admin/library";
import { postGerman } from "@/features/content/german";
import { longDateTime } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";
import { PostForm } from "./post-form";

export const metadata: Metadata = { title: "Edit post" };

export default async function EditPostPage({ params, searchParams }: PageProps<"/admin/posts/[id]">) {
  const { db } = await requireAdmin();
  const { id } = await params;
  const { restored } = await searchParams;
  const [post, projects, library, series, topics] = await Promise.all([
    id === "new"
      ? null
      : db.post.findUnique({
          where: { id },
          include: {
            revisions: { orderBy: { createdAt: "desc" }, take: 10 },
            series: true,
            tags: { orderBy: { order: "asc" }, include: { tag: true } },
          },
        }),
    db.project.findMany({ orderBy: { order: "asc" }, select: { id: true, title: true } }),
    getLibrary(db),
    db.series.findMany({ orderBy: { title: "asc" }, select: { title: true } }),
    db.tag.findMany({ orderBy: { name: "asc" }, select: { name: true } }),
  ]);
  if (id !== "new" && !post) notFound();

  return (
    <>
      <PageTitle title={post ? "Edit post" : "New post"}>
        {restored && <p role="status">The older version is back as your draft. Publish it to put it on the site.</p>}
      </PageTitle>
      <PostForm
        // A restored version has to replace what is in the editor
        key={`${id}-${restored ?? ""}`}
        projects={projects.map((p) => [p.id, p.title])}
        library={library}
        allSeries={series.map((s) => s.title)}
        allTopics={topics.map((t) => t.name)}
        post={
          post && {
            id: post.id,
            version: post.updatedAt.toISOString(),
            title: post.title,
            slug: post.slug,
            excerpt: post.excerpt ?? "",
            body: post.body,
            coverId: post.coverId,
            projectId: post.projectId ?? "",
            publishedAt: post.publishedAt?.toISOString() ?? "",
            topics: post.tags.map(({ tag }) => tag.name).join(", "),
            series: post.series?.title ?? "",
            seriesOrder: post.seriesOrder?.toString() ?? "",
            live: post.status === "PUBLISHED",
            german: postGerman.safeParse(post.german).data ?? null,
          }
        }
      />
      {post && (
        <div className="mt-16 grid max-w-[42rem] gap-10 border-t pt-8">
          {post.revisions.length > 0 && (
            <section aria-labelledby="versions">
              <h2 id="versions" className="mb-4 text-xl">
                Published versions
              </h2>
              <ul className="border-t">
                {post.revisions.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-4 border-b py-3">
                    <span>{longDateTime(r.createdAt.toISOString())}</span>
                    <form action={restoreRevision}>
                      <input type="hidden" name="id" value={r.id} />
                      <Button type="submit" variant="outline" className="h-11 px-4 text-base">
                        Bring back as draft
                      </Button>
                    </form>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <DeleteButton action={deletePost} id={post.id} what="post" />
        </div>
      )}
    </>
  );
}
