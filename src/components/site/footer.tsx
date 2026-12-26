import Link from "next/link";
import type { Site } from "@/features/content/queries";
import { type Locale, localPath } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
import { ProfileLink } from "./profile-link";
import { SoundToggle } from "./sound-toggle";
import { Terminal } from "./terminal";

export function SiteFooter({ site, locale }: { site: Site; locale: Locale }) {
  return (
    <footer className="border-t">
      <div className="wrap flex flex-wrap justify-between gap-x-8 gap-y-4 py-8 text-base text-muted-foreground">
        <p>
          {site.name}, {site.location}
        </p>
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-4">
          <ul className="flex flex-wrap gap-x-6 gap-y-4">
            {site.socials.map((s) => (
              // The home page has the same links just above, beside the contact form
              <li key={s.url} className="[body:has(#contact)_&]:hidden">
                <ProfileLink {...s} />
              </li>
            ))}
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
          </ul>
          {/* These two do something here instead of leading somewhere */}
          <div className="flex items-baseline gap-x-6 max-sm:w-full sm:border-l sm:pl-6">
            <SoundToggle />
            <Terminal />
          </div>
        </div>
      </div>
    </footer>
  );
}
