import Link from "next/link";
import { Mark } from "@/components/brand/mark";
import { type Locale, localPath, otherLocale } from "@/i18n/locale";
import { ui } from "@/i18n/ui";

const links = [
  { path: "/#work", text: "work" },
  { path: "/blog", text: "blog" },
  { path: "/about", text: "about" },
  { path: "/#contact", text: "contact" },
] as const;

/** `path` is the English address of this page, or of the closest one that exists in the other language. */
export function SiteHeader({ locale = "en", path = "/" }: { locale?: Locale; path?: string }) {
  const { menu } = ui[locale];
  const other = otherLocale(locale);
  return (
    <header className="relative z-20">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-2 py-4 sm:gap-x-6 sm:py-6">
        <Link href={localPath(locale, "/")} className="flex min-h-11 items-center gap-3" aria-label={`Nabeel Wasif, ${menu.home}`}>
          <Mark className="size-9 text-accent-ink sm:size-10" />
          <span className="hidden pt-1 font-display text-lg md:inline">Nabeel Wasif</span>
        </Link>
        <nav aria-label={menu.label}>
          <ul className="flex gap-[2.5vw] font-display text-[clamp(0.8125rem,4vw,1rem)] sm:gap-7 sm:text-[1.0625rem]">
            {links.map((link) => (
              <li key={link.path}>
                <Link href={localPath(locale, link.path)} className="inline-flex min-h-11 items-center underline-offset-8 hover:underline">
                  {menu[link.text]}
                </Link>
              </li>
            ))}
            <li>
              {/* A plain link: the other language is a different document, so the browser loads it anyway */}
              <a
                href={localPath(other, path)}
                hrefLang={other}
                lang={other}
                className="inline-flex min-h-11 items-center text-accent-ink underline-offset-8 hover:underline"
              >
                {other.toUpperCase()}
                <span className="sr-only">: {other === "de" ? "Auf Deutsch lesen" : "Read in English"}</span>
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
