import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import type { Locale } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
import { LocaleProvider } from "@/i18n/provider";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

const elite = localFont({
  src: "./fonts/special-elite-latin.woff2",
  variable: "--font-elite",
  weight: "400",
  fallback: ["Courier New", "monospace"],
});

const courier = localFont({
  src: [
    { path: "./fonts/courier-prime-latin-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/courier-prime-latin-700.woff2", weight: "700", style: "normal" },
    { path: "./fonts/courier-prime-latin-400-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-courier",
  fallback: ["Courier New", "monospace"],
});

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
    <html lang={locale} className={`${elite.variable} ${courier.variable} dark`}>
      <body>
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
