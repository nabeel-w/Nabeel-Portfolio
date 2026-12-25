import type { MetadataRoute } from "next";
import { type Cover, getPosts, getProjects } from "@/features/content/queries";
import { siteUrl } from "@/lib/site-url";

const picture = (cover: Cover | null) => (cover && [siteUrl(cover.still ?? cover.src)]) || undefined;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, posts] = await Promise.all([getProjects(), getPosts()]);
  return [
    { url: siteUrl("/"), images: [siteUrl("/art/hero.webp")] },
    { url: siteUrl("/blog"), lastModified: posts[0]?.publishedAt },
    { url: siteUrl("/about") },
    { url: siteUrl("/privacy") },
    ...projects.map((p) => ({ url: siteUrl(`/work/${p.slug}`), lastModified: p.updatedAt ?? undefined, images: picture(p.cover) })),
    ...posts.map((p) => ({ url: siteUrl(`/blog/${p.slug}`), lastModified: p.updatedAt, images: picture(p.cover) })),
  ];
}
