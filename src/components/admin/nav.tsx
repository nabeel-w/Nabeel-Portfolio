"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const links = [
  ["/admin", "Overview"],
  ["/admin/posts", "Posts"],
  ["/admin/projects", "Projects"],
  ["/admin/journey", "Journey"],
  ["/admin/media", "Images"],
  ["/admin/messages", "Messages"],
  ["/admin/visitors", "Visitors"],
  ["/admin/settings", "Settings"],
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
        {links.map(([href, label]) => {
          const current = href === "/admin" ? path === href : path.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={cn("flex min-h-11 items-center rounded-md px-3 hover:bg-accent", current && "bg-accent font-bold")}
              >
                {label}
                {href === "/admin/messages" && unread}
              </Link>
            </li>
          );
        })}
        <li className="lg:mt-6 lg:border-t lg:pt-4">
          <button type="button" onClick={signOut} className="flex min-h-11 w-full items-center rounded-md px-3 hover:bg-accent">
            Sign out
          </button>
        </li>
      </ul>
    </nav>
  );
}
