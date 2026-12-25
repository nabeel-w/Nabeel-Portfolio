import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/site/markdown";
import { ReadingPage } from "@/components/site/reading-page";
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

async function Preview({ params }: PageProps<"/preview/[kind]/[id]">) {
  const { db } = await requireAdmin();
  const { kind, id } = await params;
  const post = kind === "post" ? await db.post.findUnique({ where: { id } }) : null;
  const project = kind === "project" ? await db.project.findUnique({ where: { id } }) : null;
  const page = post ? { ...post, lead: post.excerpt } : project && { ...project, lead: project.summary };
  if (!page) notFound();
  return (
    <>
      <p className="bg-primary p-3 text-center text-primary-foreground">Preview. Only you can see this.</p>
      <ReadingPage title={page.title} lead={page.lead ?? ""}>
        <Markdown>{page.body ?? ""}</Markdown>
      </ReadingPage>
    </>
  );
}
