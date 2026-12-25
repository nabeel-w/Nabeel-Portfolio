import { getPosts, getSite } from "@/features/content/queries";
import { siteUrl } from "@/lib/site-url";

const escape = (s: string) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);

export async function GET() {
  const [site, posts] = await Promise.all([getSite(), getPosts()]);
  const items = posts.map(
    (p) =>
      `<item><title>${escape(p.title)}</title><link>${siteUrl(`/blog/${p.slug}`)}</link><guid>${siteUrl(`/blog/${p.slug}`)}</guid><pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate><description>${escape(p.excerpt)}</description></item>`,
  );
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${escape(site.name)}: blog</title><link>${siteUrl("/blog")}</link><description>Notes on the projects I build</description><language>en</language>${items.join("")}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
