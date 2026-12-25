import Link from "next/link";
import type { Site } from "@/features/content/queries";
import { SoundToggle } from "./sound-toggle";
import { Terminal } from "./terminal";

export function SiteFooter({ site }: { site: Site }) {
  return (
    <footer className="border-t">
      <div className="wrap flex flex-wrap justify-between gap-x-8 gap-y-3 py-8 text-base text-muted-foreground">
        <p>
          {site.name}, {site.location}
        </p>
        <ul className="flex flex-wrap gap-x-6 gap-y-3">
          {site.socials.map((s) => (
            <li key={s.url}>
              <a className="text-link" href={s.url} rel="me noopener">
                {s.label}
              </a>
            </li>
          ))}
          <li>
            <Link className="text-link" href="/privacy">
              Privacy
            </Link>
          </li>
          <li>
            <a className="text-link" href="/feed.xml">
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
