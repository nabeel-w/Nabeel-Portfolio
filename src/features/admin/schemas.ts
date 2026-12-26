import { z } from "zod";
import { postGerman, projectGerman, siteGerman, stageGerman } from "@/features/content/german";

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Keep this under ${max} characters`)
    .transform((v) => v || null)
    .nullable()
    .default(null);
const required = (max: number, message: string) => z.string().trim().min(1, message).max(max, `Keep this under ${max} characters`);
const link = z
  .union([z.literal("").transform(() => null), z.url({ protocol: /^https?$/, error: "Use a full address starting with https://" })])
  .default(null);
const day = z
  .union([z.literal(""), z.iso.date("Use a full date")])
  .default("")
  .transform((v) => (v ? new Date(v) : null));
const slug = z
  .string()
  .trim()
  .max(80)
  .regex(/^(?:[a-z0-9]+(?:-[a-z0-9]+)*)?$/, "Use lowercase letters, numbers and single dashes")
  .default("");
const position = z.coerce.number({ error: "Use a whole number" }).int("Use a whole number").min(0).max(999).default(0);
const endsAfterStart = (v: { startedAt: Date | null; endedAt: Date | null }) => !v.startedAt || !v.endedAt || v.endedAt >= v.startedAt;
const endError = { path: ["endedAt"], message: "The end is before the start" };

/** "One, two, three" */
const names = z
  .string()
  .max(500)
  .default("")
  .transform((v) => [
    ...new Set(
      v
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  ]);

/** Which record is being edited, and the version the editor was looking at. */
const record = { id: text(40), version: text(40), intent: z.enum(["save", "publish", "unpublish"]).default("save") };

export const postSchema = z.object({
  ...record,
  german: postGerman.optional(),
  title: required(140, "Give the post a title"),
  slug,
  excerpt: text(200),
  body: z.string().max(200_000, "This post is too long to save").default(""),
  coverId: text(40),
  projectId: text(40),
  publishedAt: z
    .union([z.literal(""), z.iso.datetime("Use a full date and time")])
    .default("")
    .transform((v) => (v ? new Date(v) : null)),
  topics: names,
  series: text(80),
  seriesOrder: z
    .union([z.literal("").transform(() => null), z.coerce.number().int().min(1).max(99)], "Use a whole number from 1 to 99")
    .default(null),
});

export const projectSchema = z
  .object({
    ...record,
    german: projectGerman.optional(),
    title: required(120, "Give the project a name"),
    slug,
    tagline: text(120),
    summary: text(200),
    body: z.string().max(200_000, "This case study is too long to save").default(""),
    role: text(120),
    stage: z.enum(["BUILDING", "LIVE", "SHIPPED", "RETIRED"]),
    startedAt: day,
    endedAt: day,
    repoUrl: link,
    liveUrl: link,
    coverId: text(40),
    order: position,
    technologies: names,
  })
  .refine(endsAfterStart, endError);

export const milestoneSchema = z
  .object({
    id: text(40),
    kind: z.enum(["WORK", "EDUCATION", "PLACE"]),
    german: stageGerman.optional(),
    title: required(140, "Say what this was"),
    organisation: text(120),
    city: text(80),
    country: text(80),
    remote: z.literal("on").optional().transform(Boolean),
    visible: z.literal("on").optional().transform(Boolean),
    startedAt: day,
    endedAt: day,
    order: position,
  })
  .refine(endsAfterStart, endError);

/** The texts of a project that its older versions keep. */
export const projectTexts = z.object({
  title: z.string(),
  tagline: z.string().nullable(),
  summary: z.string().nullable(),
  role: z.string().nullable(),
  body: z.string().nullable(),
  german: projectGerman.nullable().catch(null),
});

export const settingsSchema = z.object({
  german: siteGerman.optional(),
  name: required(80, "Your name can't be empty"),
  role: required(80, "Your job title can't be empty"),
  location: text(80),
  bio: text(1000),
  availability: text(200),
  /** Missing when a file is uploaded, which is changed by its own buttons */
  cvUrl: link.unwrap().optional(),
  socials: z
    .array(
      z.object({
        label: required(40, "Name this link"),
        url: z.url({ protocol: /^https?$/, error: "Use a full address starting with https://" }),
      }),
    )
    .max(8),
});

/** What a form shows after it was sent. */
export type ActionState = { ok: boolean; message: string; errors?: Record<string, string | undefined>; version?: string } | null;
