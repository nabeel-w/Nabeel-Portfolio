import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminNav } from "@/components/admin/nav";
import { Mark } from "@/components/brand/mark";
import { notSpam } from "@/features/admin/library";
import { requireAdmin } from "@/lib/session";

// Every screen here reads the session, so none can be prerendered
export const instant = false;

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="room min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="border-b px-5 py-4 lg:border-r lg:border-b-0 lg:py-8">
        <Link href="/" className="flex min-h-11 items-center gap-3">
          <Mark className="size-9 text-accent-ink" />
          <span className="pt-1 font-display">See the site</span>
        </Link>
        <AdminNav
          unread={
            <Suspense>
              <Unread />
            </Suspense>
          }
        />
      </aside>
      <main className="min-w-0 px-5 py-8 sm:px-10 lg:py-12">
        <Suspense fallback={<p>Loading…</p>}>
          <Guard>{children}</Guard>
        </Suspense>
      </main>
    </div>
  );
}

async function Unread() {
  const { db } = await requireAdmin();
  const count = await db.contactSubmission.count({ where: { read: false, OR: notSpam } });
  return (
    count > 0 && <span className="ml-auto rounded-full bg-accent-ink px-2 text-sm leading-6 font-bold text-background">{count} new</span>
  );
}

async function Guard({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return children;
}
