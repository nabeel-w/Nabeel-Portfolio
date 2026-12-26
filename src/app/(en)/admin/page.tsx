import Link from "next/link";
import { RowList } from "@/components/admin/page-title";
import { buttonVariants } from "@/components/ui/button";
import { getReport } from "@/features/analytics/report";
import { recentErrors } from "@/features/health/errors";
import { isLate, lastBackup } from "@/features/health/nightly";
import { notSpam, postState } from "@/features/admin/library";
import { longDate } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";
import { cn } from "@/lib/utils";

export default async function OverviewPage() {
  const { db, user } = await requireAdmin();
  const now = new Date();
  const [recent, errors, backup, unread, drafts, week] = await Promise.all([
    db.post.findMany({ orderBy: { updatedAt: "desc" }, take: 5 }),
    recentErrors(db, now),
    lastBackup(db),
    db.contactSubmission.count({ where: { read: false, OR: notSpam } }),
    db.post.count({ where: { status: "DRAFT" } }),
    getReport(db, 7, now),
  ]);
  const figures = [
    { href: "/admin/messages", label: unread === 1 ? "new message" : "new messages", value: unread },
    { href: "/admin/posts", label: drafts === 1 ? "draft" : "drafts", value: drafts },
    { href: "/admin/visitors?days=7", label: "page views this week", value: week.daily.reduce((sum, day) => sum + day.views, 0) },
  ];
  return (
    <>
      <header className="code relative mb-12 max-w-[60rem] overflow-hidden rounded-lg bg-background p-6 text-foreground sm:min-h-[17rem] sm:p-9 sm:pr-64">
        <h1 className="text-heading">Hello, {user.name}</h1>
        <ul className="my-7 flex flex-wrap gap-x-10 gap-y-4">
          {figures.map((figure) => (
            <li key={figure.href}>
              <Link href={figure.href} className="group flex flex-col">
                <span className="font-display text-title leading-none text-accent-ink">{figure.value.toLocaleString("en-GB")}</span>
                <span className="text-muted-foreground group-hover:underline">{figure.label}</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/admin/posts/new" className={cn(buttonVariants(), "h-11 px-5 text-base")}>
          Write a post
        </Link>
        <picture>
          <source srcSet="/art/wave-still.webp" media="(prefers-reduced-motion: reduce)" />
          <img src="/art/wave.gif" alt="" width={315} height={420} className="absolute right-4 -bottom-28 hidden h-auto w-72 sm:block" />
        </picture>
      </header>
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
