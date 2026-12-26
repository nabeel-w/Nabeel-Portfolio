import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { Markdown } from "@/components/site/markdown";
import { pill } from "@/components/site/pill";
import { ReadingPage } from "@/components/site/reading-page";
import { ShareLinks } from "@/components/site/share-links";
import { getMovedSlug, getPost, getPosts } from "@/features/content/queries";
import { JsonLd, postGraph } from "@/features/seo/json-ld";
import { shareMetadata } from "@/features/seo/share";
import { type Locale, localPath } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
import { longDate } from "@/lib/dates";
import { mainHeadings } from "@/lib/headings";
import { partsOf } from "@/lib/series";
import { siteUrl } from "@/lib/site-url";
import { ItemLink } from "./item-link";

export async function postMetadata(slug: string, locale: Locale): Promise<Metadata> {
  const post = await getPost(slug, locale);
  if (!post) return {};
  const share = shareMetadata({
    locale,
    path: `/blog/${post.slug}`,
    title: post.title,
    description: post.excerpt,
    both: post.hasGerman,
  });
  return {
    title: post.title,
    description: post.excerpt,
    ...share,
    openGraph: {
      ...share.openGraph,
      type: "article",
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: ["Nabeel Wasif"],
    },
  };
}

export async function PostView({ slug, locale }: { slug: string; locale: Locale }) {
  const text = pages[locale].blog;
  const post = await getPost(slug, locale);
  if (!post) {
    const moved = await getMovedSlug("post", slug);
    if (moved) permanentRedirect(localPath(locale, `/blog/${moved}`));
    notFound();
  }
  // Not translated yet, so the English one has to do
  if (post.lang !== locale) redirect(`/blog/${post.slug}`);
  const posts = await getPosts(locale);
  const parts = partsOf(post, posts);
  const part = parts.findIndex((p) => p.slug === post.slug) + 1;
  const at = posts.findIndex((p) => p.slug === post.slug);
  const around = [
    { label: text.newer, post: posts[at - 1] },
    { label: text.older, post: posts[at + 1] },
  ].filter((item) => item.post);

  return (
    <ReadingPage
      title={post.title}
      lead={post.excerpt}
      locale={locale}
      here={`/blog/${post.slug}`}
      path={post.hasGerman ? undefined : "/blog"}
      contents={mainHeadings(post.body)}
      cover={post.cover && !post.body.includes(post.cover.src) ? post.cover : null}
      meta={
        <div className="mt-8 grid gap-5">
          <p className="flex flex-wrap gap-x-7 gap-y-3 text-muted-foreground">
            <span>
              <time dateTime={post.publishedAt}>{longDate(post.publishedAt, locale)}</time>, {text.minutes(post.minutes)}
            </span>
            {parts.length > 1 && (
              <a className="text-link" href="#series">
                {text.part(part, parts.length)}
                <span className="sr-only">
                  : <span lang="en">{post.series?.title}</span>
                </span>
              </a>
            )}
            {post.project && (
              <span>
                {text.about}{" "}
                <ItemLink className="text-link" locale={locale} lang={post.project.lang} path={`/work/${post.project.slug}`}>
                  {post.project.title}
                </ItemLink>
              </span>
            )}
          </p>
          {post.topics.length > 0 && (
            <ul aria-label={text.topics} className="flex flex-wrap gap-2">
              {post.topics.map((topic) => (
                <li key={topic.slug}>
                  <Link className={pill} href={`${localPath(locale, "/blog")}?topic=${topic.slug}`}>
                    {topic.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      }
    >
      <article>
        <Markdown locale={locale}>{post.body}</Markdown>
      </article>
      <ShareLinks url={siteUrl(localPath(locale, `/blog/${post.slug}`))} />
      {parts.length > 1 && (
        <nav id="series" aria-labelledby="series-title" className="mt-14 max-w-[42rem] scroll-mt-10 border-t pt-8">
          <h2 id="series-title" className="text-heading" lang="en">
            {post.series?.title}
          </h2>
          <p className="sr-only">{text.series}</p>
          <ol className="mt-6 grid list-decimal gap-3 pl-6 marker:text-accent-ink">
            {parts.map((p) => (
              <li key={p.slug}>
                {p.slug === post.slug ? (
                  <span aria-current="page" className="font-bold">
                    {p.title}
                  </span>
                ) : (
                  <ItemLink className="text-link" locale={locale} lang={p.lang} path={`/blog/${p.slug}`}>
                    {p.title}
                  </ItemLink>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}
      {parts.length !== posts.length && around.length > 0 && (
        <nav aria-label={text.more} className="mt-14 grid gap-8 border-t pt-8 sm:grid-cols-2">
          {around.map(({ label, post: other }) => (
            <p key={label}>
              <span className="block text-muted-foreground">{label}</span>
              <ItemLink className="text-link" locale={locale} lang={other.lang} path={`/blog/${other.slug}`}>
                {other.title}
              </ItemLink>
            </p>
          ))}
        </nav>
      )}
      <JsonLd data={postGraph(post, locale)} />
    </ReadingPage>
  );
}
