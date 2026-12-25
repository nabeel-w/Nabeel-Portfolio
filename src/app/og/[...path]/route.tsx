import { getPost, getPosts, getProject, getProjects, getSite } from "@/features/content/queries";
import { shareCard } from "@/features/seo/share-card";
import { longDate } from "@/lib/dates";

export async function generateStaticParams() {
  const [posts, projects] = await Promise.all([getPosts(), getProjects()]);
  return [["home"], ["blog"], ["privacy"], ["about"], ...posts.map((p) => ["blog", p.slug]), ...projects.map((p) => ["work", p.slug])].map(
    (path) => ({
      path,
    }),
  );
}

async function cardFor([section, slug, ...rest]: string[]) {
  if (rest.length) return null;
  if (section === "home" && !slug) return { title: "I build software that has to be right", note: (await getSite()).role };
  if (section === "blog" && !slug) return { title: "Notes on the projects I build", note: "Blog" };
  if (section === "privacy" && !slug) return { title: "No cookies. No tracking.", note: "Privacy" };
  if (section === "about" && !slug) {
    const site = await getSite();
    return { title: `Who is ${site.name}?`, note: site.role };
  }
  if (section === "blog") {
    const post = await getPost(slug);
    return post && { title: post.title, note: longDate(post.publishedAt) };
  }
  if (section === "work" && slug) {
    const project = await getProject(slug);
    return project && { title: project.title, note: project.tagline };
  }
  return null;
}

export async function GET(_request: Request, { params }: RouteContext<"/og/[...path]">) {
  const card = await cardFor((await params).path);
  return card ? shareCard(card) : new Response("Not found", { status: 404 });
}
