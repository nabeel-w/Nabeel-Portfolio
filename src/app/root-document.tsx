import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import type { Locale } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
import { LocaleProvider } from "@/i18n/provider";
import { siteUrl } from "@/lib/site-url";
import { fontVariables } from "./fonts";
import "./globals.css";

export const rootMetadata = (locale: Locale): Metadata => ({
  metadataBase: new URL(siteUrl()),
  title: { default: pages[locale].siteTitle, template: "%s | Nabeel Wasif" },
  description: pages[locale].siteDescription,
  // Indexing is the default. Saying so here would contradict the "noindex" that Next.js adds to missing pages
  robots: { "max-image-preview": "large" },
});

export const rootViewport: Viewport = { themeColor: "#050a07", colorScheme: "dark" };

/** The document around every page. Each language has its own root layout, so `lang` is right without any JavaScript. */
export function RootDocument({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <html lang={locale} className={`${fontVariables} dark`}>
      <body>
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
