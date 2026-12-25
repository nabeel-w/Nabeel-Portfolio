import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { Markdown } from "@/components/site/markdown";
import { ReadingPage } from "@/components/site/reading-page";
import { ShareLinks } from "@/components/site/share-links";
import { getMovedSlug, getPost, getPosts } from "@/features/content/queries";
import { JsonLd, postGraph } from "@/features/seo/json-ld";
import { shareMetadata } from "@/features/seo/share";
import { type Locale, localPath } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
import { longDate } from "@/lib/dates";
import { mainHeadings } from "@/lib/headings";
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
      path={post.hasGerman ? `/blog/${post.slug}` : "/blog"}
      contents={mainHeadings(post.body)}
      meta={
        <p className="mt-8 text-muted-foreground">
          <time dateTime={post.publishedAt}>{longDate(post.publishedAt, locale)}</time>, {text.minutes(post.minutes)}
          {post.project && (
            <>
              , {text.about}{" "}
              <ItemLink className="text-link" locale={locale} lang={post.project.lang} path={`/work/${post.project.slug}`}>
                {post.project.title}
              </ItemLink>
            </>
          )}
        </p>
      }
    >
      <article>
        <Markdown locale={locale}>{post.body}</Markdown>
      </article>
      <ShareLinks url={siteUrl(localPath(locale, `/blog/${post.slug}`))} />
      {around.length > 0 && (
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
