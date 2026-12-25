import type { Metadata } from "next";
import { DeleteButton } from "@/components/admin/form";
import { PageTitle } from "@/components/admin/page-title";
import { Button, buttonVariants } from "@/components/ui/button";
import { deleteMessage, markMessage } from "@/features/admin/actions";
import { longDateTime } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Messages" };

export default async function MessagesPage() {
  const { db } = await requireAdmin();
  const messages = await db.contactSubmission.findMany({ orderBy: [{ read: "asc" }, { createdAt: "desc" }], take: 200 });
  return (
    <>
      <PageTitle title="Messages">Sent through the contact form. New ones come first.</PageTitle>
      {messages.length === 0 && <p className="text-muted-foreground">Nothing yet.</p>}
      <ul className="max-w-[46rem] border-t">
        {messages.map((m) => (
          <li key={m.id} className="grid gap-4 border-b py-7">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6">
              <h2 className="text-xl">
                {m.name}
                {!m.read && <span className="ml-3 text-base text-accent-ink">New</span>}
              </h2>
              <p className="text-muted-foreground">{longDateTime(m.createdAt.toISOString())}</p>
            </div>
            <p className="break-all text-muted-foreground">{m.email}</p>
            <p className="break-words whitespace-pre-wrap">{m.message}</p>
            <div className="flex flex-wrap gap-3">
              <a
                href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent("Your message to me")}`}
                className={cn(buttonVariants(), "h-11 px-4 text-base")}
              >
                Reply by email
              </a>
              <form action={markMessage}>
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="read" value={m.read ? "" : "yes"} />
                <Button type="submit" variant="outline" className="h-11 px-4 text-base">
                  {m.read ? "Mark as new" : "Mark as read"}
                </Button>
              </form>
              <DeleteButton action={deleteMessage} id={m.id} what="message" />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
