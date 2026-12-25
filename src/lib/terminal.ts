import { type Locale, localPath } from "@/i18n/locale";

export type Reply = { lines: string[]; go?: string; close?: boolean; clear?: boolean };

const places: Record<string, string> = {
  work: "/#work",
  blog: "/blog",
  about: "/about",
  journey: "/#journey",
  contact: "/#contact",
  home: "/",
};

const en = {
  hello: "You found the terminal. Type help.",
  opening: (place: string) => `Opening ${place}…`,
  help: [
    "ls            what is here",
    "cd <place>    go there",
    "whoami        who you are",
    "strum         play a chord",
    "clear, exit",
    "There are a few more. Guess.",
  ],
  lost: (place: string) => `cd: ${place || "where to"}? Try ls`,
  secrets: "Redacted by Anonify. For good.",
  cat: "The cat is asleep on the keyboard.",
  whoami: "A visitor with excellent taste.",
  strum: "E minor. Always E minor.",
  hired: "Permission granted. Opening the contact form…",
  sudo: "Nice try. This incident will be reported to nobody.",
  rm: "AI proposes, a person decides. This person says no.",
  blue: "You wake up in your browser and believe whatever you want.",
  red: ["Red it is. The rabbit hole starts at the blog.", "Try: cd blog"],
  unknown: (command: string) => `${command}: never heard of it. Try help`,
};

const de: typeof en = {
  hello: "Du hast das Terminal gefunden. Tippe help.",
  opening: (place) => `Öffne ${place} …`,
  help: [
    "ls            was es hier gibt",
    "cd <Ort>      dorthin gehen",
    "whoami        wer du bist",
    "strum         einen Akkord spielen",
    "clear, exit",
    "Es gibt noch ein paar mehr. Rate mal.",
  ],
  lost: (place) => `cd: ${place || "wohin"}? Versuch ls`,
  secrets: "Geschwärzt von Anonify. Endgültig.",
  cat: "Die Katze schläft auf der Tastatur.",
  whoami: "Ein Gast mit ausgezeichnetem Geschmack.",
  strum: "E-Moll. Immer E-Moll.",
  hired: "Zugriff gewährt. Das Kontaktformular öffnet sich …",
  sudo: "Netter Versuch. Dieser Vorfall wird niemandem gemeldet.",
  rm: "Die KI schlägt vor, ein Mensch entscheidet. Dieser Mensch sagt nein.",
  blue: "Du wachst in deinem Browser auf und glaubst, was du glauben willst.",
  red: ["Also die rote. Der Kaninchenbau beginnt im Blog.", "Versuch: cd blog"],
  unknown: (command) => `${command}: nie gehört. Versuch help`,
};

const replies = { en, de };
export const hello = (locale: Locale) => replies[locale].hello;

/** What the hidden terminal answers. Kept apart from the window so it can be tested. */
export function run(input: string, locale: Locale = "en"): Reply {
  const text = replies[locale];
  const [command = "", ...rest] = input.trim().toLowerCase().split(/\s+/);
  const target = rest.join(" ").replace(/^[/~]+/, "");
  const open = (place: string): Reply => ({ lines: [text.opening(place)], go: localPath(locale, places[place]) });
  if (!command) return { lines: [] };
  if (Object.hasOwn(places, command) && !rest.length) return open(command);
  switch (command) {
    case "help":
      return { lines: text.help };
    case "ls":
      return { lines: [Object.keys(places).join("  "), "secrets.txt"] };
    case "cd":
      return Object.hasOwn(places, target) ? open(target) : { lines: [text.lost(target)] };
    case "cat":
      return { lines: target === "secrets.txt" ? ["████████ ███ ██████", text.secrets] : [text.cat] };
    case "whoami":
      return { lines: [text.whoami] };
    case "strum":
      return { lines: [text.strum] };
    case "sudo":
      return /hire/.test(target) ? { lines: [text.hired], go: localPath(locale, places.contact) } : { lines: [text.sudo] };
    case "rm":
      return { lines: [text.rm] };
    case "pill":
      return target === "blue" ? { lines: [text.blue], close: true } : { lines: text.red };
    case "deutsch":
      return { lines: ["Mein Deutsch lädt noch…  [██░░░░░░░░]"] };
    case "clear":
      return { lines: [], clear: true };
    case "exit":
    case "quit":
      return { lines: [], close: true };
    default:
      return { lines: [text.unknown(command)] };
  }
}
