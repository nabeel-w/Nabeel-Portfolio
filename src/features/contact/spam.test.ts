import { describe, expect, it } from "vitest";
import { type Clues, spamReasons } from "./spam";

const check = (message: string, more: Partial<Clues> = {}) =>
  spamReasons({ name: "Ada Lovelace", email: "ada@example.com", message, seconds: 40, seenBefore: false, ...more });

describe("spam checks", () => {
  it.each([
    ["a short hello", "Hi Nabeel, nice site!"],
    [
      "a recruiter with a link",
      "We have a working student role in Erfurt that fits you. Details: https://jobs.example.com/123. Can we talk this week?",
    ],
    ["someone who asks about SEO", "I read how you did SEO for your portfolio. How long did it take?"],
    [
      "a bug report with code",
      "Anonify crashed with TypeError at getServerSideProps, see https://github.com/x/y/issues/1 and https://github.com/x/y/issues/2",
    ],
    [
      "German with long words",
      "Hallo Nabeel, die Rechtsschutzversicherungsgesellschaft sucht eine Werkstudentenstelle für Softwareentwicklung.",
    ],
    ["Hindi", "नमस्ते नबील, आपकी वेबसाइट बहुत अच्छी है।"],
    ["Urdu", "السلام علیکم، آپ کا کام بہت اچھا لگا۔"],
    ["Bengali", "নমস্কার, আপনার কাজ খুব ভালো লাগল।"],
    ["shouting", "PLEASE WRITE BACK TO ME ABOUT THE PROJECT WE TALKED ABOUT LAST WEEK, IT IS URGENT"],
    ["a crypto job", "We build a crypto wallet and look for a backend engineer in Berlin."],
  ])("lets through %s, with and without JavaScript", (_what, message) => {
    expect(check(message)).toBeNull();
    expect(check(message, { seconds: null })).toBeNull();
  });

  it.each([
    ["an SEO pitch", "Our agency can boost your traffic with quality backlinks and SEO. Visit https://rank.example.com", {}],
    ["a German pitch", "Wir bringen dich auf Seite 1 bei Google und sorgen für mehr Besucher.", {}],
    ["link code", 'Nice post <a href="http://x.test">here</a> thank you', {}],
    ["many links from a script", "Look https://a.test https://b.test https://c.test", { seconds: null }],
    ["a link as a name", "Hello there, how are you?", { name: "Free www.prizes.test" }],
    ["random letters", "qWeRtYuIoPaSd", {}],
    ["a script that types too fast", "Great, look at https://a.test today my friend please", { seconds: 0.4 }],
    ["a copy sent by someone else", "Hello, I want to work with you.", { seenBefore: true }],
  ])("sets aside %s and says why", (_what, message, more) => {
    expect(check(message, more)?.length).toBeGreaterThan(0);
  });
});
