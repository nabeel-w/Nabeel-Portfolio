import Link from "next/link";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PageTitle({ title, children, add }: { title: string; children?: ReactNode; add?: { href: string; label: string } }) {
  return (
    <header className="mb-10 flex flex-wrap items-end justify-between gap-6">
      <div>
        <h1 className="text-heading">{title}</h1>
        {children && <div className="mt-2 max-w-[42rem] text-muted-foreground">{children}</div>}
      </div>
      {add && (
        <Link href={add.href} className={cn(buttonVariants(), "h-11 px-5 text-base")}>
          {add.label}
        </Link>
      )}
    </header>
  );
}

export function RowList({ rows, empty }: { rows: { href: string; title: string; note: string; state: string }[]; empty: string }) {
  if (!rows.length) return <p className="text-muted-foreground">{empty}</p>;
  return (
    <ul className="max-w-[60rem] border-t">
      {rows.map((row) => (
        <li key={row.href} className="border-b">
          <Link href={row.href} className="grid gap-x-8 gap-y-1 px-2 py-4 hover:bg-accent sm:grid-cols-[1fr_auto_7rem]">
            <span className="font-bold">{row.title}</span>
            <span className="text-muted-foreground">{row.note}</span>
            <span className={cn("flex items-center gap-2", row.state === "Draft" ? "text-muted-foreground" : "text-accent-ink")}>
              <span
                aria-hidden="true"
                className={cn("size-2.5 rounded-full border border-current", row.state !== "Draft" && "bg-current")}
              />
              {row.state}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
