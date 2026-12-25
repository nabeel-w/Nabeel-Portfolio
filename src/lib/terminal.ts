export type Reply = { lines: string[]; go?: string; close?: boolean; clear?: boolean };

const places: Record<string, string> = {
  work: "/#work",
  blog: "/blog",
  about: "/about",
  journey: "/#journey",
  contact: "/#contact",
  home: "/",
};

/** What the hidden terminal answers. Kept apart from the window so it can be tested. */
export function run(input: string): Reply {
  const [command = "", ...rest] = input.trim().toLowerCase().split(/\s+/);
  const target = rest.join(" ").replace(/^[/~]+/, "");
  if (!command) return { lines: [] };
  if (Object.hasOwn(places, command) && !rest.length) return { lines: [`Opening ${command}…`], go: places[command] };
  switch (command) {
    case "help":
      return {
        lines: [
          "ls            what is here",
          "cd <place>    go there",
          "whoami        who you are",
          "strum         play a chord",
          "clear, exit",
          "There are a few more. Guess.",
        ],
      };
    case "ls":
      return { lines: [Object.keys(places).join("  "), "secrets.txt"] };
    case "cd":
      return Object.hasOwn(places, target)
        ? { lines: [`Opening ${target}…`], go: places[target] }
        : { lines: [`cd: ${target || "where to"}? Try ls`] };
    case "cat":
      return target === "secrets.txt"
        ? { lines: ["████████ ███ ██████", "Redacted by Anonify. For good."] }
        : { lines: ["The cat is asleep on the keyboard."] };
    case "whoami":
      return { lines: ["A visitor with excellent taste."] };
    case "strum":
      return { lines: ["E minor. Always E minor."] };
    case "sudo":
      return /hire/.test(target)
        ? { lines: ["Permission granted. Opening the contact form…"], go: "/#contact" }
        : { lines: ["Nice try. This incident will be reported to nobody."] };
    case "rm":
      return { lines: ["AI proposes, a person decides. This person says no."] };
    case "pill":
      return target === "blue"
        ? { lines: ["You wake up in your browser and believe whatever you want."], close: true }
        : { lines: ["Red it is. The rabbit hole starts at the blog.", "Try: cd blog"] };
    case "deutsch":
      return { lines: ["Mein Deutsch lädt noch…  [██░░░░░░░░]"] };
    case "clear":
      return { lines: [], clear: true };
    case "exit":
    case "quit":
      return { lines: [], close: true };
    default:
      return { lines: [`${command}: never heard of it. Try help`] };
  }
}
