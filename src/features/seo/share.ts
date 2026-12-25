import type { Metadata } from "next";
import { type Locale, localPath } from "@/i18n/locale";
import { pages } from "@/i18n/pages";

type Options = {
  locale: Locale;
  /** The English address */
  path: string;
  title: string;
  description?: string;
  /** False when this page exists in one language only */
  both?: boolean;
};

/** Address, language and share fields for a page. Nested metadata replaces its parent's, so each page passes the full set. */
export function shareMetadata({
  locale,
  path,
  title,
  description,
  both = true,
}: Options): Pick<Metadata, "openGraph" | "twitter" | "alternates"> {
  const url = localPath(locale, path);
  const images = [
    { url: `/og${localPath(locale, path === "/" ? "/home" : path)}`, width: 1200, height: 630, alt: pages[locale].shareAlt(title) },
  ];
  return {
    alternates: {
      canonical: url,
      types: { "application/rss+xml": localPath(locale, "/feed.xml") },
      ...(both && { languages: { en: path, de: localPath("de", path), "x-default": path } }),
    },
    openGraph: { type: "website", siteName: "Nabeel Wasif", locale: locale === "de" ? "de_DE" : "en_GB", url, title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
