import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Markdown } from "@/components/site/markdown";
import { ReadingPage } from "@/components/site/reading-page";
import { ShareLinks } from "@/components/site/share-links";
import { getMovedSlug, getPost, getPosts } from "@/features/content/queries";
import { JsonLd, postGraph } from "@/features/seo/json-ld";
import { shareMetadata } from "@/features/seo/share";
import { longDate } from "@/lib/dates";
import { mainHeadings } from "@/lib/headings";
import { siteUrl } from "@/lib/site-url";

export async function generateStaticParams() {
  return (await getPosts()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return {};
  const share = shareMetadata(`/blog/${post.slug}`, post.title, post.excerpt);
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

export default async function PostRoute({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) {
    const moved = await getMovedSlug("post", slug);
    if (moved) permanentRedirect(`/blog/${moved}`);
    notFound();
  }
  const posts = await getPosts();
  const at = posts.findIndex((p) => p.slug === post.slug);
  const around = [
    { label: "Newer", post: posts[at - 1] },
    { label: "Older", post: posts[at + 1] },
  ].filter((item) => item.post);

  return (
    <ReadingPage
      title={post.title}
      lead={post.excerpt}
      contents={mainHeadings(post.body)}
      meta={
        <p className="mt-8 text-muted-foreground">
          <time dateTime={post.publishedAt}>{longDate(post.publishedAt)}</time>, {post.minutes} min read
          {post.project && (
            <>
              , about{" "}
              <Link className="text-link" href={`/work/${post.project.slug}`}>
                {post.project.title}
              </Link>
            </>
          )}
        </p>
      }
    >
      <article>
        <Markdown>{post.body}</Markdown>
      </article>
      <ShareLinks url={siteUrl(`/blog/${post.slug}`)} />
      {around.length > 0 && (
        <nav aria-label="More posts" className="mt-14 grid gap-8 border-t pt-8 sm:grid-cols-2">
          {around.map(({ label, post: other }) => (
            <p key={label}>
              <span className="block text-muted-foreground">{label}</span>
              <Link className="text-link" href={`/blog/${other.slug}`}>
                {other.title}
              </Link>
            </p>
          ))}
        </nav>
      )}
      <JsonLd data={postGraph(post)} />
    </ReadingPage>
  );
}
