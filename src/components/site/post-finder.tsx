"use client";

import { useSearchParams } from "next/navigation";
import { type ReactNode, Suspense, useState } from "react";
import { useUi } from "@/i18n/provider";
import { cn } from "@/lib/utils";

export type Findable = { slug: string; topics: { slug: string; name: string }[]; words: string; item: ReactNode };

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Narrows the list by topic and words. Until it runs, and without JavaScript, the whole list is there. */
export function PostFinder({ posts }: { posts: Findable[] }) {
  return (
    <Suspense fallback={<List posts={posts} />}>
      <Finder posts={posts} />
    </Suspense>
  );
}

const List = ({ posts }: { posts: Findable[] }) => <ol className="border-t">{posts.map((post) => post.item)}</ol>;

function Finder({ posts }: { posts: Findable[] }) {
  const text = useUi().finder;
  const [words, setWords] = useState("");
  const topics = [...new Map(posts.flatMap((post) => post.topics).map((topic) => [topic.slug, topic])).values()];
  const wanted = useSearchParams().get("topic");
  const topic = topics.find((t) => t.slug === wanted)?.slug;
  const parts = plain(words).split(/\s+/).filter(Boolean);
  const found = posts.filter(
    (post) => (!topic || post.topics.some((t) => t.slug === topic)) && parts.every((part) => plain(post.words).includes(part)),
  );
  // In the address, so a topic can be linked to and the back button works
  const choose = (slug?: string) => history.pushState(null, "", slug ? `?topic=${slug}` : location.pathname);
  const pill =
    "min-h-11 cursor-pointer rounded-md border px-4 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground";
  return (
    <>
      <search className="mb-10 flex flex-wrap items-center gap-x-8 gap-y-5">
        <label className="flex items-center gap-3">
          {text.label}
          <input
            type="search"
            value={words}
            onChange={(event) => setWords(event.target.value)}
            className="h-11 w-full max-w-64 rounded-md border border-input bg-transparent px-3"
          />
        </label>
        {topics.length > 0 && (
          <div role="group" aria-label={text.topics} className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={!topic} onClick={() => choose()} className={pill}>
              {text.all}
            </button>
            {topics.map((t) => (
              <button key={t.slug} type="button" aria-pressed={topic === t.slug} onClick={() => choose(t.slug)} className={pill}>
                {t.name}
              </button>
            ))}
          </div>
        )}
      </search>
      <p role="status" className={cn(found.length ? "sr-only" : "border-t py-9")}>
        {topic || parts.length > 0 ? text.found(found.length) : ""}
      </p>
      {found.length > 0 && <List posts={found} />}
    </>
  );
}
