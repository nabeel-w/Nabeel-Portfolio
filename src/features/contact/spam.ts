/**
 * Adds up small clues that a message is an advert or came from a script. No single weak clue is enough,
 * because a wrong guess costs more than an advert in the inbox. Nothing leaves the server.
 */
export type Clues = {
  name: string;
  email: string;
  message: string;
  /** From the first touch of the form to sending it. Null without JavaScript, which is what most scripts look like */
  seconds: number | null;
  /** Someone else already sent exactly this text */
  seenBefore: boolean;
};

const SPAM_FROM = 4;
/** How a set-aside message is marked in the `source` column, followed by the reasons. */
export const SPAM = "spam: ";
export const SPAM_DAYS = 30;

const link = /https?:\/\/|www\.|\b[\w-]+\.(?:com|net|org|ru|xyz|top|shop|site|online|info|biz|club|link)\b/i;
const markup = /\[(?:url|link|img)\b|<a\s|<\/\w+>|href\s*=/i;
const pitches = [
  /\bseo\b|search engine optimi[sz]ation|suchmaschinenoptimierung/i,
  /\bback ?links?\b|\bguest posts?\b|\bgastbeitr(?:ag|äge)\b|\bdomain authority\b|\bsponsored (?:post|article)s?\b/i,
  /\b(?:first|top) (?:page|spot|position) (?:of|on|in) google\b|\brank(?:ing)? (?:higher|on google|#?1)\b|\bseite (?:1|eins) bei google\b/i,
  /\b(?:more|increase|boost|drive)\b.{0,20}\b(?:traffic|leads|followers)\b|\bmehr (?:besucher|kunden|follower)\b/i,
  /\b(?:casino|betting|viagra|cialis|escort|onlyfans|payday)\b/i,
  /\b(?:bitcoin|crypto|forex|binary options)\b.{0,60}\b(?:invest|profit|earn|trading|return)|\b(?:invest|profit|earn)\w*.{0,60}\b(?:bitcoin|crypto|forex)\b/i,
  /\b(?:earn|make|win|won|verdiene?n?)\b.{0,25}(?:[$€£]\s?\d|\d\s?[$€£]|\bmoney (?:online|fast)\b|\bgeld online\b)/i,
  /\b(?:we|our (?:team|agency|company)) (?:offer|provide|speciali[sz]e)\b.{0,60}\b(?:web ?(?:site)? ?(?:design|development)|app development|marketing|outsourc)/i,
  /\bunsubscribe\b|\bopt[ -]?out\b|\blimited (?:time )?offer\b|\bact now\b/i,
];

/** "kJhgTTqwPzx": a long Latin word that jumps between capitals, or has hardly any vowels. */
const gibberish = (word: string) => {
  if (!/^[A-Za-z]{9,}$/.test(word)) return false;
  const jumps = word.match(/[a-z][A-Z]/g)?.length ?? 0;
  const vowels = word.match(/[aeiouy]/gi)?.length ?? 0;
  return jumps >= 3 || vowels / word.length < 0.12;
};

/** The reasons, strongest guess first, or null when the message looks fine. */
export function spamReasons({ name, email, message, seconds, seenBefore }: Clues): string[] | null {
  const found: [number, string][] = [];
  const add = (points: number, reason: string) => points > 0 && found.push([points, reason]);
  const words = message.split(/\s+/).filter(Boolean);

  if (seenBefore) add(4, "the same text came from someone else");
  if (link.test(name)) add(4, "a link as a name");
  if (markup.test(message)) add(4, "link code in the text");

  const links = words.filter((word) => link.test(word)).length;
  add(Math.min(links, 3), links === 1 ? "a link" : `${links} links`);
  if (links && words.length < 6) add(2, "hardly anything besides the link");

  const pitched = pitches.filter((pitch) => pitch.test(message)).length;
  add(Math.min(pitched * 2, 6), "sounds like an advert");

  if ([name, ...words].filter(gibberish).length) add(words.length < 4 ? 4 : 2, "random letters");
  if (name.trim().toLowerCase() === message.trim().toLowerCase()) add(3, "the name and the text are the same");
  const letters = message.match(/\p{L}/gu) ?? [];
  if (letters.length > 40 && (message.match(/\p{Lu}/gu)?.length ?? 0) / letters.length > 0.6) add(1, "mostly capitals");
  // Gmail ignores dots, so scripts scatter them to make one address look like many
  if (/@g(?:oogle)?mail\.com$/i.test(email) && (email.split("@")[0].match(/\./g)?.length ?? 0) >= 4) add(2, "an address full of dots");

  if (seconds === null) add(1, "sent without a normal browser");
  else if (seconds < 3) add(3, "written in under three seconds");

  const total = found.reduce((sum, [points]) => sum + points, 0);
  return total >= SPAM_FROM ? found.sort((a, b) => b[0] - a[0]).map(([, reason]) => reason) : null;
}
