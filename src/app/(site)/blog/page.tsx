import type { Metadata } from "next";
import Link from "next/link";
import { ReadingPage } from "@/components/site/reading-page";
import { getPosts } from "@/features/content/queries";
import { blogGraph, JsonLd } from "@/features/seo/json-ld";
import { shareMetadata } from "@/features/seo/share";
import { longDate } from "@/lib/dates";

const description = "Notes on the projects I build: what broke, what shipped and what I would do differently.";

export const metadata: Metadata = { title: "Blog", description, ...shareMetadata("/blog", "Blog", description) };

export default async function BlogPage() {
  const posts = await getPosts();
  return (
    <ReadingPage title="Blog" lead={description}>
      <ol className="border-t">
        {posts.map((post) => (
          <li key={post.slug} className="grid gap-x-12 gap-y-2 border-b py-9 md:grid-cols-[13rem_1fr]">
            <p className="text-muted-foreground">
              <time dateTime={post.publishedAt}>{longDate(post.publishedAt)}</time>
              <span className="block">{post.minutes} min read</span>
            </p>
            <div>
              <h2 className="text-heading">
                <Link className="hover:underline" href={`/blog/${post.slug}`}>
                  {post.title}
                </Link>
              </h2>
              <p className="mt-3 max-w-[42rem]">{post.excerpt}</p>
            </div>
          </li>
        ))}
      </ol>
      <JsonLd data={blogGraph(posts)} />
    </ReadingPage>
  );
}
