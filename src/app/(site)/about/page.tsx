import type { Metadata } from "next";
import Link from "next/link";
import { ReadingPage } from "@/components/site/reading-page";
import { getProjects, getSite, getStages } from "@/features/content/queries";
import { JsonLd, profileGraph } from "@/features/seo/json-ld";
import { shareMetadata } from "@/features/seo/share";

const description = "Who Nabeel Wasif is, what he works on now, what comes next and how to reach him.";

export const metadata: Metadata = { title: "About", description, ...shareMetadata("/about", "About Nabeel Wasif", description) };

/** Each heading is a question people ask, answered in a sentence or two from the same content as the rest of the site. */
export default async function AboutPage() {
  const [site, projects, stages] = await Promise.all([getSite(), getProjects(), getStages()]);
  const now = stages.filter((s) => s.state === "now");
  const next = stages.filter((s) => s.state === "next");
  const done = stages.filter((s) => s.state === "done");
  const tools = [...new Set(projects.flatMap((p) => p.technologies))];

  return (
    <ReadingPage title="About" lead={[site.role, site.location].filter(Boolean).join(", ")}>
      <div className="prose-room">
        <h2>Who is {site.name}?</h2>
        <p>{site.bio}</p>

        {now.length > 0 && (
          <>
            <h2>What do I do now?</h2>
            {now.map((s) => (
              <p key={s.id}>
                {s.title} at {s.organisation}
                {s.remote && ", working remotely"} ({s.period}).
              </p>
            ))}
          </>
        )}

        {next.length > 0 && (
          <>
            <h2>What comes next?</h2>
            {next.map((s) => (
              <p key={s.id}>
                {s.title} at {s.organisation} in {[s.city, s.country].filter(Boolean).join(", ")}.
              </p>
            ))}
          </>
        )}

        <h2>What have I built?</h2>
        <ul>
          {projects.map((p) => (
            <li key={p.slug}>
              <Link href={`/work/${p.slug}`}>{p.title}</Link>: {p.summary}
            </li>
          ))}
        </ul>

        {tools.length > 0 && (
          <>
            <h2>What do I build with?</h2>
            <p>{new Intl.ListFormat("en-GB").format(tools)}. Each of these is in one of the projects above.</p>
          </>
        )}

        {done.length > 0 && (
          <>
            <h2>Where was I before?</h2>
            <ul>
              {done.map((s) => (
                <li key={s.id}>
                  {s.title}, {s.organisation}
                  {s.period && ` (${s.period})`}
                </li>
              ))}
            </ul>
          </>
        )}

        <h2>How can you reach me?</h2>
        <p>
          Through the <Link href="/#contact">contact form</Link>
          {site.socials.map((s) => (
            <span key={s.url}>
              , on{" "}
              <a href={s.url} rel="me noopener">
                {s.label}
              </a>
            </span>
          ))}
          .
        </p>
        {site.cvUrl && (
          <p>
            <a href={site.cvUrl} rel="noopener">
              Read my CV
            </a>
          </p>
        )}
      </div>
      <JsonLd data={profileGraph(site)} />
    </ReadingPage>
  );
}
