import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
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

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Nabeel Wasif, software engineer", template: "%s | Nabeel Wasif" },
  description:
    "Nabeel Wasif is a full-stack software engineer building AI-assisted products, and the maintainer of Anonify, an open-source document redaction tool.",
  robots: { index: true, follow: true, "max-image-preview": "large" },
  alternates: { types: { "application/rss+xml": "/feed.xml" } },
};

export const viewport: Viewport = { themeColor: "#050a07", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${elite.variable} ${courier.variable} dark`}>
      <body>{children}</body>
    </html>
  );
}
