import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/site/markdown";
import { ReadingPage } from "@/components/site/reading-page";
import { postGerman, projectGerman } from "@/features/content/german";
import { requireAdmin } from "@/lib/session";

export const instant = false;
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

export default function PreviewPage(props: PageProps<"/preview/[kind]/[id]">) {
  return (
    <Suspense>
      <Preview {...props} />
    </Suspense>
  );
}

async function Preview({ params, searchParams }: PageProps<"/preview/[kind]/[id]">) {
  const { db } = await requireAdmin();
  const { kind, id } = await params;
  const post = kind === "post" ? await db.post.findUnique({ where: { id } }) : null;
  const project = kind === "project" ? await db.project.findUnique({ where: { id } }) : null;
  const german = (await searchParams).language === "de";
  const own = post ? { ...post, lead: post.excerpt } : project && { ...project, lead: project.summary };
  const [postDe, projectDe] = [postGerman.safeParse(post?.german).data, projectGerman.safeParse(project?.german).data];
  const translated = postDe ? { ...postDe, lead: postDe.excerpt } : projectDe && { ...projectDe, lead: projectDe.summary };
  const page = german ? translated : own;
  if (!page) notFound();
  const locale = german ? "de" : "en";
  return (
    <>
      <p className="bg-primary p-3 text-center text-primary-foreground">Preview. Only you can see this.</p>
      <ReadingPage title={page.title} lead={page.lead ?? ""} locale={locale}>
        <Markdown locale={locale}>{page.body ?? ""}</Markdown>
      </ReadingPage>
    </>
  );
}
