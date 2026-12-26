import type { Locale } from "./locale";

/** Texts that client components need. Page texts are in pages.ts, which stays on the server. */
const en = {
  menu: { label: "Main", home: "home", work: "Work", blog: "Blog", about: "About", contact: "Contact" },
  contact: {
    name: "Name",
    email: "Email",
    message: "Message",
    send: "Send it",
    sending: "Sending…",
    thanks: "Got it, thank you. I'll write back to your email.",
    marked: "Not sent yet. Check the marked fields.",
    failed: "That didn't go through. Try again, or write to me on LinkedIn.",
    tooMany: "That's a lot of messages. Try again in an hour, or write to me on LinkedIn.",
    needName: "Tell me your name",
    needEmail: "That doesn't look like an email address",
    needMessage: "Write a little more, so I know what it's about",
    tooLong: "That is too long",
  },
  splash: {
    title: "Loading stage 1",
    lines: ["Threading the typewriter", "Combing the curls", "Making it rain", "Ready"],
    skip: "Press anything to skip",
  },
  finder: {
    label: "Search",
    topics: "Topics",
    all: "All",
    found: (n: number) => (n === 0 ? "Nothing here matches that." : n === 1 ? "1 post" : `${n} posts`),
  },
  copy: { idle: "Copy", done: "Copied", failed: "Couldn't copy" },
  share: { copy: "Copy the link", linkedin: "Share on LinkedIn" },
  picture: { pause: "Pause", play: "Play", open: "Open full size" },
  diagram: { label: "Diagram", asText: "Read the diagram as text" },
  broken: { title: "Something broke", text: "That one is on me, not on you. Trying again often helps.", retry: "Try again" },
  sound: { label: "Sound", on: "on", off: "off" },
};

const de: typeof en = {
  menu: { label: "Hauptmenü", home: "Startseite", work: "Projekte", blog: "Blog", about: "Profil", contact: "Kontakt" },
  contact: {
    name: "Name",
    email: "E-Mail",
    message: "Nachricht",
    send: "Abschicken",
    sending: "Wird gesendet …",
    thanks: "Angekommen, danke! Ich antworte dir per E-Mail.",
    marked: "Noch nicht gesendet. Sieh dir bitte die markierten Felder an.",
    failed: "Das hat nicht geklappt. Versuch es noch einmal oder schreib mir auf LinkedIn.",
    tooMany: "Das waren viele Nachrichten. Versuch es in einer Stunde wieder oder schreib mir auf LinkedIn.",
    needName: "Verrate mir deinen Namen",
    needEmail: "Das sieht nicht nach einer E-Mail-Adresse aus",
    needMessage: "Schreib etwas mehr, damit ich weiß, worum es geht",
    tooLong: "Das ist zu lang",
  },
  splash: {
    title: "Level 1 wird geladen",
    lines: ["Farbband einspannen", "Locken kämmen", "Regen anstellen", "Fertig"],
    skip: "Beliebige Taste zum Überspringen",
  },
  finder: {
    label: "Suche",
    topics: "Themen",
    all: "Alle",
    found: (n) => (n === 0 ? "Dazu gibt es hier nichts." : n === 1 ? "1 Beitrag" : `${n} Beiträge`),
  },
  copy: { idle: "Kopieren", done: "Kopiert", failed: "Kopieren hat nicht geklappt" },
  share: { copy: "Link kopieren", linkedin: "Auf LinkedIn teilen" },
  picture: { pause: "Anhalten", play: "Abspielen", open: "In voller Größe öffnen" },
  diagram: { label: "Diagramm", asText: "Diagramm als Text lesen" },
  broken: {
    title: "Etwas ist kaputtgegangen",
    text: "Das liegt an mir, nicht an dir. Oft hilft ein zweiter Versuch.",
    retry: "Noch einmal versuchen",
  },
  sound: { label: "Ton", on: "an", off: "aus" },
};

export const ui: Record<Locale, typeof en> = { en, de };
