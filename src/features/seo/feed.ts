import { getPosts, getSite } from "@/features/content/queries";
import { type Locale, localPath } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
import { siteUrl } from "@/lib/site-url";

const escape = (s: string) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

/** The posts of one language as RSS. */
export async function feed(locale: Locale) {
  const [site, posts] = await Promise.all([getSite(locale), getPosts(locale)]);
  const text = pages[locale].feed;
  const items = posts
    .filter((p) => p.lang === locale)
    .map((p) => {
      const url = siteUrl(localPath(locale, `/blog/${p.slug}`));
      return `<item><title>${escape(p.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate><description>${escape(p.excerpt)}</description>${p.topics.map((t) => `<category>${escape(t.name)}</category>`).join("")}</item>`;
    });
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${escape(text.title(site.name))}</title><link>${siteUrl(localPath(locale, "/blog"))}</link><description>${escape(text.description)}</description><language>${locale}</language>${items.join("")}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
