import Link from "next/link";
import { Mark } from "@/components/brand/mark";

const links = [
  { href: "/#work", label: "Work" },
  { href: "/blog", label: "Blog" },
  { href: "/#journey", label: "Journey" },
  { href: "/#contact", label: "Contact" },
];

export function SiteHeader() {
  return (
    <header className="relative z-20">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-6 py-4 sm:py-6">
        <Link href="/" className="flex min-h-11 items-center gap-3" aria-label="Nabeel Wasif, home">
          <Mark className="size-10 text-accent-ink" />
          <span className="hidden pt-1 font-display text-lg sm:inline">Nabeel Wasif</span>
        </Link>
        <nav aria-label="Main">
          <ul className="flex gap-4 font-display text-[1.0625rem] sm:gap-8">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="inline-flex min-h-11 items-center underline-offset-8 hover:underline">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
