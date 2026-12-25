import { getPost, getPosts, getProject, getProjects, getSite } from "@/features/content/queries";
import { shareCard } from "@/features/seo/share-card";
import { type Locale, locales } from "@/i18n/locale";
import { pages } from "@/i18n/pages";
import { longDate } from "@/lib/dates";

export async function generateStaticParams() {
  const all = await Promise.all(
    locales.map(async (locale) => {
      const [posts, projects] = await Promise.all([getPosts(locale), getProjects(locale)]);
      const own = (item: { lang: Locale }) => item.lang === locale;
      const paths = [
        ...["home", "blog", "privacy", "about"].map((name) => [name]),
        ...posts.filter(own).map((p) => ["blog", p.slug]),
        ...projects.filter(own).map((p) => ["work", p.slug]),
      ];
      return paths.map((path) => ({ path: locale === "de" ? ["de", ...path] : path }));
    }),
  );
  return all.flat();
}

async function cardFor([section, slug, ...rest]: string[], locale: Locale) {
  if (rest.length) return null;
  const text = pages[locale];
  if (!slug)
    switch (section) {
      case "home":
        return { title: text.home.headline, note: (await getSite(locale)).role };
      case "blog":
        return { title: text.cards.blog, note: text.blog.title };
      case "privacy":
        return { title: text.cards.privacy, note: text.privacy };
      case "about": {
        const site = await getSite(locale);
        return { title: text.about.who(site.name), note: site.role };
      }
      default:
        return null;
    }
  if (section === "blog") {
    const post = await getPost(slug, locale);
    return post?.lang === locale ? { title: post.title, note: longDate(post.publishedAt, locale) } : null;
  }
  if (section === "work") {
    const project = await getProject(slug, locale);
    return project?.lang === locale ? { title: project.title, note: project.tagline } : null;
  }
  return null;
}

export async function GET(_request: Request, { params }: RouteContext<"/og/[...path]">) {
  const { path } = await params;
  const card = await (path[0] === "de" ? cardFor(path.slice(1), "de") : cardFor(path, "en"));
  return card ? shareCard(card) : new Response("Not found", { status: 404 });
}
