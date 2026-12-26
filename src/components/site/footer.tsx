import Link from "next/link";
import { BrandIcon, brandOf } from "@/components/brand/brand-icon";
import type { Site } from "@/features/content/queries";
import { type Locale, localPath } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
import { SoundToggle } from "./sound-toggle";
import { Terminal } from "./terminal";

export function SiteFooter({ site, locale }: { site: Site; locale: Locale }) {
  return (
    <footer className="border-t">
      <div className="wrap flex flex-wrap justify-between gap-x-8 gap-y-3 py-8 text-base text-muted-foreground">
        <p>
          {site.name}, {site.location}
        </p>
        <ul className="flex flex-wrap gap-x-6 gap-y-3">
          {site.socials.map((s) => {
            const brand = brandOf(s.url);
            return (
              <li key={s.url} className="flex items-center gap-2">
                {brand && <BrandIcon brand={brand} className="size-[1.125rem]" />}
                <a className="text-link" href={s.url} rel="me noopener">
                  {s.label}
                </a>
              </li>
            );
          })}
          <li>
            <Link className="text-link" href={localPath(locale, "/privacy")}>
              {pages[locale].privacy}
            </Link>
          </li>
          <li>
            <a className="text-link" href={localPath(locale, "/feed.xml")}>
              RSS
            </a>
          </li>
          <li>
            <SoundToggle />
          </li>
          <li>
            <Terminal />
          </li>
        </ul>
      </div>
    </footer>
  );
}
