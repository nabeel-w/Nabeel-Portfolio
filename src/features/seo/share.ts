import type { Metadata } from "next";

/** Open Graph and Twitter fields for a page. Nested metadata replaces its parent's, so each page passes the full set. */
export function shareMetadata(path: string, title: string, description?: string): Pick<Metadata, "openGraph" | "twitter" | "alternates"> {
  const images = [
    { url: `/og${path === "/" ? "/home" : path}`, width: 1200, height: 630, alt: `${title}, beside a low-poly character of Nabeel Wasif` },
  ];
  return {
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "Nabeel Wasif", locale: "en_GB", url: path, title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
