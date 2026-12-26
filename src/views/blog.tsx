import type { Metadata } from "next";
import { PostFinder } from "@/components/site/post-finder";
import { ReadingPage } from "@/components/site/reading-page";
import { getPosts } from "@/features/content/queries";
import { blogGraph, JsonLd } from "@/features/seo/json-ld";
import { shareMetadata } from "@/features/seo/share";
import type { Locale } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
import { longDate } from "@/lib/dates";
import { mainHeadings } from "@/lib/headings";
import { ItemLink } from "./item-link";

export function blogMetadata(locale: Locale): Metadata {
  const { title, description } = pages[locale].blog;
  return { title, description, ...shareMetadata({ locale, path: "/blog", title, description }) };
}

export async function BlogView({ locale }: { locale: Locale }) {
  const text = pages[locale].blog;
  const posts = await getPosts(locale);
  return (
    <ReadingPage title={text.title} lead={text.description} locale={locale} here="/blog">
      <PostFinder
        posts={posts.map((post) => ({
          slug: post.slug,
          topics: post.topics,
          words: [post.title, post.excerpt, post.project?.title, ...mainHeadings(post.body).map((h) => h.text)].join(" "),
          item: (
            <li key={post.slug} className="grid gap-x-12 gap-y-2 border-b py-9 md:grid-cols-[13rem_1fr]">
              <p className="text-muted-foreground">
                <time dateTime={post.publishedAt}>{longDate(post.publishedAt, locale)}</time>
                <span className="block">{text.minutes(post.minutes)}</span>
              </p>
              <div>
                <h2 className="text-heading">
                  <ItemLink
                    className="decode hover:text-accent-ink hover:underline"
                    locale={locale}
                    lang={post.lang}
                    path={`/blog/${post.slug}`}
                  >
                    {post.title}
                  </ItemLink>
                </h2>
                <p lang={post.lang} className="mt-3 max-w-[42rem]">
                  {post.excerpt}
                </p>
              </div>
            </li>
          ),
        }))}
      />
      <JsonLd data={blogGraph(posts, locale)} />
    </ReadingPage>
  );
}
