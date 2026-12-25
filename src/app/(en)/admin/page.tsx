import { PageTitle, RowList } from "@/components/admin/page-title";
import { postState } from "@/features/admin/library";
import { longDate } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";

export default async function OverviewPage() {
  const { db, user } = await requireAdmin();
  const now = new Date();
  const recent = await db.post.findMany({ orderBy: { updatedAt: "desc" }, take: 5 });
  return (
    <>
      <PageTitle title={`Hello, ${user.name}`} add={{ href: "/admin/posts/new", label: "Write a post" }} />
      <h2 className="mb-4 text-xl">Last edited</h2>
      <RowList
        empty="No posts yet."
        rows={recent.map((p) => ({
          href: `/admin/posts/${p.id}`,
          title: p.title,
          note: `Edited ${longDate(p.updatedAt.toISOString())}`,
          state: postState(p, now),
        }))}
      />
    </>
  );
}
