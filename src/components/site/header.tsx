import Link from "next/link";
import { Mark } from "@/components/brand/mark";
import { type Locale, localPath, otherLocale } from "@/i18n/locale";
import { ui } from "@/i18n/ui";
import { HeaderBar } from "./header-bar";

const links = [
  { path: "/#work", text: "work" },
  { path: "/blog", text: "blog" },
  { path: "/about", text: "about" },
  { path: "/#contact", text: "contact" },
] as const;

type Props = {
  locale?: Locale;
  /** The English address of this page, or of the closest one that exists in the other language */
  path?: string;
  /** The English address of this page, to mark it in the menu */
  here?: string;
};

const currentFor = (text: string, here = "") => (here === `/${text}` ? "page" : here.startsWith(`/${text}/`) ? "true" : undefined);

export function SiteHeader({ locale = "en", path = "/", here }: Props) {
  const { menu } = ui[locale];
  const other = otherLocale(locale);
  return (
    // Keeps its height while the bar inside is floating, so the page doesn't jump
    <header className="relative z-20 h-[4.75rem] sm:h-[5.75rem]">
      <HeaderBar>
        <div className="wrap flex items-center justify-between gap-x-2 py-4 sm:gap-x-6 sm:py-6">
          <Link href={localPath(locale, "/")} className="flex min-h-11 items-center gap-3" aria-label={`Nabeel Wasif, ${menu.home}`}>
            <Mark className="size-9 text-accent-ink sm:size-10" />
            <span className="hidden pt-1 font-display text-lg md:inline">Nabeel Wasif</span>
          </Link>
          <nav aria-label={menu.label}>
            <ul className="flex gap-[2.8vw] font-display text-[clamp(0.8125rem,4vw,1.0625rem)] min-[22.5rem]:gap-[3.4vw] sm:gap-7">
              {links.map((link) => (
                <li key={link.path}>
                  <Link
                    href={localPath(locale, link.path)}
                    aria-current={currentFor(link.text, here)}
                    className="inline-flex min-h-11 items-center decoration-1 underline-offset-8 hover:underline aria-[current]:text-accent-ink aria-[current]:underline aria-[current]:decoration-2"
                  >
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
      </HeaderBar>
    </header>
  );
}
