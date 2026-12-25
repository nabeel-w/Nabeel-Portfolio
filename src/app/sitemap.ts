import type { MetadataRoute } from "next";
import { type Cover, getPosts, getProjects } from "@/features/content/queries";
import { localPath } from "@/i18n/locale";
import { siteUrl } from "@/lib/site-url";

type Entry = MetadataRoute.Sitemap[number];
const picture = (cover: Cover | null) => (cover && [siteUrl(cover.still ?? cover.src)]) || undefined;

/** One entry per language, each naming both, which is how search engines pair them up. */
function entries(path: string, more: Omit<Entry, "url"> = {}, hasGerman = true): Entry[] {
  const en = siteUrl(path);
  if (!hasGerman) return [{ url: en, ...more }];
  const de = siteUrl(localPath("de", path));
  const alternates = { languages: { en, de, "x-default": en } };
  return [en, de].map((url) => ({ url, alternates, ...more }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, posts] = await Promise.all([getProjects(), getPosts()]);
  return [
    ...entries("/", { images: [siteUrl("/art/hero.webp")] }),
    ...entries("/blog", { lastModified: posts[0]?.publishedAt }),
    ...entries("/about"),
    ...entries("/privacy"),
    ...projects.flatMap((p) =>
      entries(`/work/${p.slug}`, { lastModified: p.updatedAt ?? undefined, images: picture(p.cover) }, p.hasGerman),
    ),
    ...posts.flatMap((p) => entries(`/blog/${p.slug}`, { lastModified: p.updatedAt, images: picture(p.cover) }, p.hasGerman)),
  ];
}
