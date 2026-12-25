export type Source = "DIRECT" | "SEARCH" | "AI" | "SOCIAL" | "REFERRAL" | "EMAIL";

// Checked in order: Gemini, Copilot and Gmail live on search companies' domains
const known: [Source, RegExp][] = [
  [
    "AI",
    /(^|\.)(chatgpt\.com|openai\.com|claude\.ai|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com|you\.com|mistral\.ai|deepseek\.com)$/,
  ],
  ["EMAIL", /^(mail\.|outlook\.)/],
  [
    "SEARCH",
    /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|ecosia\.org|yahoo\.[a-z.]+|search\.brave\.com|startpage\.com|qwant\.com|yandex\.[a-z.]+)$/,
  ],
  [
    "SOCIAL",
    /(^|\.)(linkedin\.com|lnkd\.in|t\.co|x\.com|twitter\.com|reddit\.com|facebook\.com|instagram\.com|youtube\.com|news\.ycombinator\.com|bsky\.app|threads\.net|mastodon\.social)$/,
  ],
];

/** Only the site's name is kept, never the full address someone came from. */
export function classify(referrer: string, ownHost: string | null): { source: Source; referrer: string | null } {
  let host: string;
  try {
    host = new URL(referrer).hostname.replace(/^www\./, "");
  } catch {
    return { source: "DIRECT", referrer: null };
  }
  if (!host || host === ownHost?.replace(/^www\./, "").replace(/:\d+$/, "")) return { source: "DIRECT", referrer: null };
  return { source: known.find(([, pattern]) => pattern.test(host))?.[0] ?? "REFERRAL", referrer: host.slice(0, 100) };
}

export const isBot = (agent: string | null) =>
  !agent ||
  /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|node-fetch|facebookexternalhit|embedly|scanner/i.test(agent);

export const deviceOf = (agent: string) =>
  /ipad|tablet/i.test(agent) ? "Tablet" : /mobi|android|iphone/i.test(agent) ? "Phone" : "Computer";
