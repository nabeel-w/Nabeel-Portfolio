export type InSeries = { slug: string; publishedAt: string; series: { slug: string; title: string; order: number | null } | null };

/** The published posts of the same series in reading order: by part number, then by date. */
export function partsOf<T extends InSeries>(post: InSeries, posts: T[]): T[] {
  if (!post.series) return [];
  const { slug } = post.series;
  const order = (p: T) => p.series!.order ?? Infinity;
  return posts
    .filter((p) => p.series?.slug === slug)
    .sort((a, b) => (order(a) === order(b) ? a.publishedAt.localeCompare(b.publishedAt) : order(a) - order(b)));
}
