import { PageTitle, RowList } from "@/components/admin/page-title";
import { recentErrors } from "@/features/health/errors";
import { isLate, lastBackup } from "@/features/health/nightly";
import { postState } from "@/features/admin/library";
import { longDate } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";

export default async function OverviewPage() {
  const { db, user } = await requireAdmin();
  const now = new Date();
  const [recent, errors, backup] = await Promise.all([
    db.post.findMany({ orderBy: { updatedAt: "desc" }, take: 5 }),
    recentErrors(db, now),
    lastBackup(db),
  ]);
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
      <h2 className="mt-12 mb-4 text-xl">Is everything working?</h2>
      <p className="mb-4 max-w-[46rem]">
        {backup ? `Your content was last backed up on ${longDate(backup.toISOString())}.` : "The first backup is made tonight."}
        {isLate(backup, now) && " That is too long ago: look at the nightly job in Vercel."}
      </p>
      {errors.length === 0 ? (
        <p className="text-muted-foreground">No page broke in the last seven days.</p>
      ) : (
        <ul className="max-w-[46rem] border-t">
          {errors.map((error) => (
            <li key={error.what} className="border-b py-4">
              <p className="break-words">{error.what}</p>
              <p className="text-muted-foreground">
                {error.times === 1 ? "Once" : `${error.times} times`} this week, last on {longDate(error.last.toISOString())}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
