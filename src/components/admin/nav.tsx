"use client";

import { ChartNoAxesColumn, FileText, FolderKanban, House, Images, LogOut, Mail, Milestone, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const links = [
  ["/admin", "Overview", House],
  ["/admin/posts", "Posts", FileText],
  ["/admin/projects", "Projects", FolderKanban],
  ["/admin/journey", "Journey", Milestone],
  ["/admin/media", "Images", Images],
  ["/admin/messages", "Messages", Mail],
  ["/admin/visitors", "Visitors", ChartNoAxesColumn],
  ["/admin/settings", "Settings", Settings],
] as const;

export function AdminNav({ unread }: { unread?: ReactNode }) {
  const path = usePathname();
  async function signOut() {
    await fetch("/api/auth/sign-out", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    location.assign("/login");
  }
  return (
    <nav aria-label="Admin" className="mt-3 lg:mt-8">
      <ul className="-mx-3 flex flex-wrap lg:block">
        {links.map(([href, label, Icon]) => {
          const current = href === "/admin" ? path === href : path.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn("flex min-h-11 items-center gap-3 rounded-md px-3 hover:bg-accent", current && "bg-accent font-bold")}
              >
                <Icon
                  aria-hidden="true"
                  className={cn("size-[1.125rem] shrink-0", current ? "text-accent-ink" : "text-muted-foreground")}
                />
                {label}
                {href === "/admin/messages" && unread}
              </Link>
            </li>
          );
        })}
        <li className="lg:mt-6 lg:border-t lg:pt-4">
          <button type="button" onClick={signOut} className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 hover:bg-accent">
            <LogOut aria-hidden="true" className="size-[1.125rem] text-muted-foreground" />
            Sign out
          </button>
        </li>
      </ul>
    </nav>
  );
}
