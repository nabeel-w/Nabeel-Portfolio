import { z } from "zod";

/** German versions are stored as JSON beside the English fields, so covers, dates and addresses exist only once. */
const words = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters`);
const body = z.string().max(200_000, "This text is too long to save");

export const postGerman = z.object({ title: words(140), excerpt: words(300), body });
export const projectGerman = z.object({ title: words(120), tagline: words(160), summary: words(300), role: words(120), body });
export const stageGerman = z.object({ title: words(140), city: words(80), country: words(80) });
export const siteGerman = z.object({ role: words(80), location: words(80), bio: words(1200), availability: words(200).default("") });

export type PostGerman = z.infer<typeof postGerman>;
export type ProjectGerman = z.infer<typeof projectGerman>;
export type StageGerman = z.infer<typeof stageGerman>;
export type SiteGerman = z.infer<typeof siteGerman>;

/** The fields a German page can't do without. The rest may stay empty and fall back to English. */
export const needed = { post: ["title", "excerpt", "body"], project: ["title", "summary", "body"] } as const;

export const isBlank = (german: Record<string, string>) => Object.values(german).every((value) => !value.trim());
export const isComplete = <T extends Record<string, string>>(german: T, keys: readonly (keyof T)[]) =>
  keys.every((key) => german[key].trim());

/** Collects the form fields named "german.title", "german.body" and so on. Undefined when the form has none, so nothing is wiped. */
export const germanFields = (form: FormData) => {
  const fields = [...form].filter(([name]) => name.startsWith("german."));
  return fields.length ? Object.fromEntries(fields.map(([name, value]) => [name.slice("german.".length), value])) : undefined;
};
