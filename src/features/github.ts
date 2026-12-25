import "server-only";
import { cacheLife } from "next/cache";
import { z } from "zod";

const release = z.object({ tag_name: z.string().max(40), published_at: z.iso.datetime(), html_url: z.url() });
export type Release = { version: string; publishedAt: string; url: string };

/** The newest release of a public GitHub project, asked for once a day. Null when there is none or GitHub doesn't answer. */
export async function latestRelease(repoUrl: string): Promise<Release | null> {
  "use cache";
  cacheLife("days");
  const repo = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(repoUrl)?.[1];
  if (!repo) return null;
  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" },
      signal: AbortSignal.timeout(4000),
    });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    const { tag_name: version, published_at: publishedAt, html_url: url } = release.parse(await response.json());
    return { version, publishedAt, url };
  } catch (error) {
    // Worth another try soon, not in a day. The page is fine without it
    cacheLife("hours");
    console.warn("No release from GitHub", error);
    return null;
  }
}
