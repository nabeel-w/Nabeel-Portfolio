"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { z } from "zod";
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { germanFields, isBlank, isComplete, needed } from "@/features/content/german";
import { invalidate } from "@/features/content/invalidate";
import { getSite } from "@/features/content/queries";
import { connectedAddress, consentUrl, disconnect, gmailReady, openMailbox } from "@/features/mail/gmail";
import { thanksLetter } from "@/features/mail/letters";
import { documentType } from "@/features/media/document";
import { processImage, UploadError } from "@/features/media/process";
import { deleteMedia, mediaUrl, writeMedia } from "@/features/media/storage";
import { CV_PATH } from "@/lib/cv";
import { brokenDiagram } from "@/lib/diagram";
import { picturesWithoutAlt, swapPicture } from "@/lib/pictures";
import { readingMinutes } from "@/lib/reading";
import { requireAdmin } from "@/lib/session";
import { slugify } from "@/lib/slug";
import { findUses, holders } from "./library";
import { type ActionState, milestoneSchema, postSchema, projectSchema, projectTexts, settingsSchema } from "./schemas";

// Every action below is a public endpoint. Each one must start with requireAdmin().

const done = (message: string, version?: Date): ActionState => ({ ok: true, message, version: version?.toISOString() });
const failed = (message: string, errors?: Record<string, string>): ActionState => ({ ok: false, message, errors });

function invalid(error: z.ZodError): ActionState {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[issue.path.join(".")] ??= issue.message;
  return failed("Nothing was saved yet. Check the marked fields.", errors);
}

/** Everything in the form, with the German fields gathered under one key. */
const values = (form: FormData) => ({ ...Object.fromEntries(form), german: germanFields(form) });
type German = Record<string, string>;
/** Undefined leaves the column alone. */
const orNull = (german?: German) => german && (isBlank(german) ? Prisma.DbNull : german);

/** Half a German version can be a draft, but it can't go live. */
function halfGerman<T extends German>(german: T | undefined, keys: readonly (keyof T & string)[]): ActionState {
  if (!german || isBlank(german) || isComplete(german, keys)) return null;
  const errors = keys.filter((key) => !german[key].trim()).map((key) => [`german.${key}`, "The German version needs this too"]);
  return failed("Not published yet. Finish the German version, or empty all of it.", Object.fromEntries(errors));
}

const STALE = "This was changed somewhere else since you opened it. Copy your text, reload the page and try again.";
const TAKEN = { slug: "Another page uses this address, or used to" };

/** The address to use, and the old ones that should keep redirecting to it. */
function nextSlug(wanted: string, title: string, current: { slug: string; previousSlugs: string[]; publishedAt: Date | null } | null) {
  const slug = wanted || current?.slug || slugify(title) || randomBytes(4).toString("hex");
  const old = current?.previousSlugs ?? [];
  const moved = current?.publishedAt && current.slug !== slug ? [...old, current.slug] : old;
  return { slug, previousSlugs: [...new Set(moved)].filter((s) => s !== slug) };
}

/** Names with their addresses. "Next.js" and "next js" are the same thing, and the last spelling saved is the one shown everywhere. */
const bySlug = (names: string[]) => [
  ...new Map(names.map((name) => [slugify(name), { name, slug: slugify(name) }])).values().filter((item) => item.slug),
];

const publishFields = (intent: string) =>
  intent === "publish" ? { status: "PUBLISHED" as const } : intent === "unpublish" ? { status: "DRAFT" as const } : {};

const savedMessage = (intent: string, live: boolean) =>
  intent === "publish"
    ? "Published. The site is updated."
    : intent === "unpublish"
      ? "Taken off the site. It is a draft again."
      : live
        ? "Draft saved. The text on the site stays the same until you publish."
        : "Draft saved.";

/** Pictures need words before they go live, for people who can't see them, and diagrams have to be drawable. */
async function notReady(
  db: PrismaClient,
  { body, german, coverId }: { body: string; german?: { body: string }; coverId: string | null },
): Promise<ActionState> {
  for (const [field, text] of [
    ["body", body],
    ["german.body", german?.body ?? ""],
  ]) {
    const mistake = await brokenDiagram(text);
    if (mistake) return failed("Not published yet. A diagram has a mistake.", { [field]: mistake });
    const count = picturesWithoutAlt(text);
    if (!count) continue;
    const what = count === 1 ? "A picture in the text has" : `${count} pictures in the text have`;
    return failed("Not published yet. Describe every picture first.", { [field]: `${what} no description. Click a picture to add one.` });
  }
  const cover = coverId ? await db.asset.findUnique({ where: { id: coverId }, select: { alt: true } }) : null;
  return cover && !cover.alt.trim() ? failed("Not published yet. The cover has no description. Add one under Images.") : null;
}

export async function savePost(_previous: ActionState, form: FormData): Promise<ActionState> {
  const { db, user } = await requireAdmin();
  const parsed = postSchema.safeParse(values(form));
  if (!parsed.success) return invalid(parsed.error);
  const { id, version, intent, slug: wanted, publishedAt, german, topics, series, seriesOrder, ...fields } = parsed.data;
  if (series && !slugify(series)) return failed("Nothing was saved yet.", { series: "Use at least one letter from A to Z" });
  if (intent === "publish" && !fields.body.trim()) return failed("Write something before you publish.", { body: "The post is empty" });

  const blocked = intent === "publish" && (await notReady(db, { ...fields, german }));
  if (blocked) return blocked;
  const half = intent === "publish" && halfGerman(german, needed.post);
  if (half) return half;

  const current = id ? await db.post.findUnique({ where: { id } }) : null;
  if (id && (!current || current.updatedAt.toISOString() !== version)) return failed(STALE);
  const address = nextSlug(wanted, fields.title, current);
  const clash = await db.post.findFirst({
    where: { OR: [{ slug: address.slug }, { previousSlugs: { has: address.slug } }], ...(id && { NOT: { id } }) },
  });
  if (clash) return failed("That address is taken.", TAKEN);

  const data = {
    ...fields,
    german: orNull(german),
    ...address,
    ...publishFields(intent),
    publishedAt: publishedAt ?? current?.publishedAt ?? (intent === "publish" ? new Date() : null),
    ...(intent === "publish" && {
      publishedBody: fields.body,
      readingMinutes: readingMinutes(fields.body),
      publishedGerman: orNull(german),
    }),
  };
  const revision =
    intent === "publish" && fields.body !== current?.publishedBody
      ? { revisions: { create: { title: fields.title, body: fields.body, authorId: user.id } } }
      : {};
  const saved = await db.$transaction(async (tx) => {
    const key = series && { slug: slugify(series) };
    const seriesId = key ? (await tx.series.upsert({ where: key, update: { title: series }, create: { ...key, title: series } })).id : null;
    const all = { ...data, ...revision, seriesId, seriesOrder: seriesId ? seriesOrder : null };
    const post = id ? await tx.post.update({ where: { id }, data: all }) : await tx.post.create({ data: all });
    await tx.postTag.deleteMany({ where: { postId: post.id } });
    for (const [order, tag] of bySlug(topics).entries()) {
      const row = await tx.tag.upsert({ where: { slug: tag.slug }, update: { name: tag.name }, create: tag });
      await tx.postTag.create({ data: { postId: post.id, tagId: row.id, order } });
    }
    // A corrected name shouldn't leave the old one behind
    await tx.series.deleteMany({ where: { posts: { none: {} } } });
    await tx.tag.deleteMany({ where: { posts: { none: {} }, projects: { none: {} } } });
    return post;
  });

  invalidate.post(saved.slug, ...(current ? [current.slug] : []));
  if (!id) redirect(`/admin/posts/${saved.id}`);
  return done(savedMessage(intent, saved.status === "PUBLISHED"), saved.updatedAt);
}

export async function restoreRevision(form: FormData): Promise<void> {
  const { db } = await requireAdmin();
  const revision = await db.postRevision.findUnique({ where: { id: String(form.get("id")) } });
  if (!revision) redirect("/admin/posts");
  await db.post.update({ where: { id: revision.postId }, data: { body: revision.body } });
  redirect(`/admin/posts/${revision.postId}?restored=${revision.id}`);
}

export async function deletePost(form: FormData): Promise<void> {
  const { db } = await requireAdmin();
  const post = await db.post.delete({ where: { id: String(form.get("id")) } }).catch(() => null);
  if (post) invalidate.post(post.slug);
  redirect("/admin/posts");
}

/** How many older versions of a project are kept. */
const VERSIONS = 20;

export async function saveProject(_previous: ActionState, form: FormData): Promise<ActionState> {
  const { db, user } = await requireAdmin();
  const parsed = projectSchema.safeParse(values(form));
  if (!parsed.success) return invalid(parsed.error);
  const { id, version, intent, slug: wanted, technologies, german, ...fields } = parsed.data;

  const blocked = intent === "publish" && (await notReady(db, { ...fields, german }));
  if (blocked) return blocked;
  const half = intent === "publish" && halfGerman(german, needed.project);
  if (half) return half;

  const current = id ? await db.project.findUnique({ where: { id } }) : null;
  if (id && (!current || current.updatedAt.toISOString() !== version)) return failed(STALE);
  const address = nextSlug(wanted, fields.title, current);
  const clash = await db.project.findFirst({
    where: { OR: [{ slug: address.slug }, { previousSlugs: { has: address.slug } }], ...(id && { NOT: { id } }) },
  });
  if (clash) return failed("That address is taken.", TAKEN);

  const data = {
    ...fields,
    german: orNull(german),
    ...address,
    ...publishFields(intent),
    publishedAt: current?.publishedAt ?? (intent === "publish" ? new Date() : null),
  };
  const saved = await db.$transaction(async (tx) => {
    const project = id ? await tx.project.update({ where: { id }, data }) : await tx.project.create({ data });
    const before = current && projectTexts.parse(current);
    if (before && JSON.stringify(before) !== JSON.stringify(projectTexts.parse(project))) {
      await tx.projectRevision.create({ data: { projectId: project.id, snapshot: before, authorId: user.id } });
      const old = await tx.projectRevision.findMany({
        where: { projectId: project.id },
        orderBy: { createdAt: "desc" },
        skip: VERSIONS,
        select: { id: true },
      });
      if (old.length) await tx.projectRevision.deleteMany({ where: { id: { in: old.map((r) => r.id) } } });
    }
    await tx.projectTechnology.deleteMany({ where: { projectId: project.id } });
    for (const [order, tech] of bySlug(technologies).entries()) {
      // The group is not shown on the site yet, so new ones start in BACKEND
      const row = await tx.technology.upsert({
        where: { slug: tech.slug },
        update: { name: tech.name },
        create: { ...tech, group: "BACKEND" },
      });
      await tx.projectTechnology.create({ data: { projectId: project.id, technologyId: row.id, order } });
    }
    return project;
  });

  invalidate.project(saved.slug, ...(current ? [current.slug] : []));
  if (!id) redirect(`/admin/projects/${saved.id}`);
  const live = saved.status === "PUBLISHED";
  return done(intent === "save" && live ? "Saved. The site is updated." : savedMessage(intent, live), saved.updatedAt);
}

export async function deleteProject(form: FormData): Promise<void> {
  const { db } = await requireAdmin();
  const project = await db.project.delete({ where: { id: String(form.get("id")) } }).catch(() => null);
  if (project) invalidate.project(project.slug);
  redirect("/admin/projects");
}

export async function saveMilestone(_previous: ActionState, form: FormData): Promise<ActionState> {
  const { db } = await requireAdmin();
  const parsed = milestoneSchema.safeParse(values(form));
  if (!parsed.success) return invalid(parsed.error);
  const { id, german, ...fields } = parsed.data;
  const data = { ...fields, german: orNull(german) };
  if (id) await db.milestone.update({ where: { id }, data });
  else await db.milestone.create({ data });
  invalidate.milestones();
  if (!id) redirect("/admin/journey");
  return done("Saved. The site is updated.");
}

export async function deleteMilestone(form: FormData): Promise<void> {
  const { db } = await requireAdmin();
  await db.milestone.deleteMany({ where: { id: String(form.get("id")) } });
  invalidate.milestones();
  redirect("/admin/journey");
}

export async function saveSettings(_previous: ActionState, form: FormData): Promise<ActionState> {
  const { db } = await requireAdmin();
  const urls = form.getAll("socialUrl").map(String);
  const socials = form
    .getAll("socialLabel")
    .map((label, i) => ({ label: String(label), url: urls[i]?.trim() ?? "" }))
    .filter((s) => s.label.trim() || s.url);
  const parsed = settingsSchema.safeParse({ ...values(form), socials });
  if (!parsed.success) {
    const state = invalid(parsed.error)!;
    const social = Object.entries(state.errors ?? {}).find(([key]) => key.startsWith("socials"));
    return social ? { ...state, errors: { ...state.errors, socials: social[1] } } : state;
  }
  const { german, ...fields } = parsed.data;
  const data = { ...fields, german: orNull(german) };
  await db.siteSettings.upsert({ where: { id: "site" }, update: data, create: { id: "site", ...data } });
  invalidate.site();
  return done("Saved. The site is updated.");
}

const removeOldCv = async (url: string | null | undefined) => {
  if (url?.startsWith(CV_PATH)) await deleteMedia(url.slice("/media/".length)).catch((error) => console.error("Old CV not removed", error));
};

export async function uploadCv(form: FormData): Promise<{ url: string } | { error: string }> {
  const { db } = await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a file first." };
  try {
    const data = Buffer.from(await file.arrayBuffer());
    const type = documentType(data);
    const site = await db.siteSettings.findUnique({ where: { id: "site" }, select: { name: true, cvUrl: true } });
    if (!site) return { error: "Save your settings once before you add a CV." };
    // The name is what people see in their downloads
    const key = `cv/${slugify(site.name) || "my"}-cv-${randomBytes(4).toString("hex")}.${type}`;
    await writeMedia(key, data);
    await db.siteSettings.update({ where: { id: "site" }, data: { cvUrl: mediaUrl(key) } });
    invalidate.site();
    await removeOldCv(site.cvUrl);
    refresh();
    return { url: mediaUrl(key) };
  } catch (error) {
    return uploadProblem(error);
  }
}

export async function removeCv(): Promise<void> {
  const { db } = await requireAdmin();
  const site = await db.siteSettings.findUnique({ where: { id: "site" }, select: { cvUrl: true } });
  await db.siteSettings.updateMany({ where: { id: "site" }, data: { cvUrl: null } });
  invalidate.site();
  await removeOldCv(site?.cvUrl);
  refresh();
}

export type LibraryImage = {
  id: string;
  url: string;
  still: string | null;
  width: number;
  height: number;
  alt: string;
  altGerman: string;
  filename: string;
};
export type UploadResult = { image: LibraryImage } | { error: string };

/** Cleans and stores the picture in a form, and gives the fields its row needs. */
async function store(form: FormData) {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) throw new UploadError("Choose an image first.");
  const image = await processImage(Buffer.from(await file.arrayBuffer()));
  const filename = file.name.slice(0, 120);
  const base = `library/${slugify(filename.replace(/\.[^.]*$/, "")).slice(0, 48) || "image"}-${randomBytes(6).toString("hex")}`;
  const key = image.still ? `${base}-anim.webp` : `${base}.webp`;
  const stillKey = image.still && `${base}-still.webp`;
  await writeMedia(key, image.data);
  if (image.still && stillKey) await writeMedia(stillKey, image.still);
  return {
    kind: image.still ? ("GIF" as const) : ("IMAGE" as const),
    provider: "vercel-blob",
    providerKey: key,
    status: "READY" as const,
    url: mediaUrl(key),
    posterUrl: stillKey && mediaUrl(stillKey),
    filename,
    mimeType: "image/webp",
    bytes: image.data.byteLength,
    width: image.width,
    height: image.height,
    blurDataUrl: image.blur,
  };
}

/** What went wrong, in words for the person uploading. */
function uploadProblem(error: unknown): { error: string } {
  if (error instanceof UploadError) return { error: error.message };
  console.error("Upload failed", error);
  return { error: "The upload didn't go through. Try again in a moment." };
}

const removeFiles = async (asset: { url: string | null; posterUrl: string | null }) => {
  for (const url of [asset.url, asset.posterUrl]) if (url) await deleteMedia(url.replace(/^\/media\//, ""));
};

export async function uploadImage(form: FormData): Promise<UploadResult> {
  const { db } = await requireAdmin();
  try {
    const data = await store(form);
    const { id } = await db.asset.create({ data });
    refresh();
    const { url, posterUrl: still, width, height, filename } = data;
    return { image: { id, url, still, width, height, alt: "", altGerman: "", filename } };
  } catch (error) {
    return uploadProblem(error);
  }
}

/** Puts another file in an image's place, everywhere it is used. Its descriptions stay. */
export async function replaceImage(form: FormData): Promise<UploadResult> {
  const { db } = await requireAdmin();
  const old = await db.asset.findUnique({ where: { id: String(form.get("id")) } });
  if (!old?.url) return { error: "That image is already gone." };
  const from = old.url;
  try {
    const data = await store(form);
    const swap = <T extends string | null>(text: T) => (text === null ? text : swapPicture(text, from, data)) as T;
    const swapTexts = (texts: Prisma.JsonValue): Prisma.InputJsonObject | undefined =>
      texts && typeof texts === "object" && !Array.isArray(texts)
        ? Object.fromEntries(
            Object.entries(texts).map(([key, value]) => [
              key,
              typeof value === "string" ? swap(value) : (swapTexts(value ?? null) ?? value ?? null),
            ]),
          )
        : undefined;
    const slugs = await db.$transaction(
      async (tx) => {
        const uses = (row: object) => JSON.stringify(row).includes(from);
        const posts = (await tx.post.findMany({ select: holders.post })).filter((p) => p.coverId === old.id || uses(p));
        const projects = (await tx.project.findMany({ select: holders.project })).filter((p) => p.coverId === old.id || uses(p));
        const versions = await tx.postRevision.findMany({ where: { body: { contains: from } }, select: { id: true, body: true } });
        const projectVersions = (await tx.projectRevision.findMany({ select: { id: true, snapshot: true } })).filter(uses);
        await tx.asset.update({ where: { id: old.id }, data });
        for (const { id, body, publishedBody, german, publishedGerman } of posts.filter(uses))
          await tx.post.update({
            where: { id },
            data: {
              body: swap(body),
              publishedBody: swap(publishedBody),
              german: swapTexts(german),
              publishedGerman: swapTexts(publishedGerman),
            },
          });
        for (const { id, body, german } of projects.filter(uses))
          await tx.project.update({ where: { id }, data: { body: swap(body), german: swapTexts(german) } });
        for (const { id, body } of versions) await tx.postRevision.update({ where: { id }, data: { body: swap(body) } });
        for (const { id, snapshot } of projectVersions)
          await tx.projectRevision.update({ where: { id }, data: { snapshot: swapTexts(snapshot) } });
        return { posts: posts.map((p) => p.slug), projects: projects.map((p) => p.slug) };
      },
      { timeout: 20_000 },
    );
    invalidate.project(...slugs.projects);
    invalidate.post(...slugs.posts);
    // Everything points at the new file by now, so a failure here only leaves an old file behind
    await removeFiles(old).catch((error) => console.error("Old files not removed", error));
    refresh();
    const { url, posterUrl: still, width, height, filename } = data;
    return { image: { id: old.id, url, still, width, height, alt: old.alt, altGerman: old.altGerman ?? "", filename } };
  } catch (error) {
    return uploadProblem(error);
  }
}

export async function saveImageAlt(_previous: ActionState, form: FormData): Promise<ActionState> {
  const { db } = await requireAdmin();
  const words = (name: string) => form.get(name)?.toString().trim().slice(0, 300);
  await db.asset.updateMany({
    where: { id: String(form.get("id")) },
    data: { alt: words("alt") ?? "", altGerman: words("altGerman") },
  });
  // Covers show this text
  invalidate.project();
  return done("Saved.");
}

export async function deleteImage(_previous: ActionState, form: FormData): Promise<ActionState> {
  const { db } = await requireAdmin();
  const asset = await db.asset.findUnique({ where: { id: String(form.get("id")) } });
  if (!asset?.url) return failed("That image is already gone.");
  const [used] = (await findUses(db))(asset);
  if (used) return failed(`"${used.title}" uses this image. Take it out there first.`);
  await db.asset.delete({ where: { id: asset.id } });
  await removeFiles(asset);
  refresh();
  return done("Deleted.");
}

export async function markMessage(form: FormData): Promise<void> {
  const { db } = await requireAdmin();
  await db.contactSubmission.updateMany({ where: { id: String(form.get("id")) }, data: { read: Boolean(form.get("read")) } });
  refresh();
}

/** Moves a message out of the spam folder. */
export async function rescueMessage(form: FormData): Promise<void> {
  const { db } = await requireAdmin();
  await db.contactSubmission.updateMany({ where: { id: String(form.get("id")) }, data: { source: null, read: false } });
  refresh();
}

export async function deleteMessage(form: FormData): Promise<void> {
  const { db } = await requireAdmin();
  await db.contactSubmission.deleteMany({ where: { id: String(form.get("id")) } });
  refresh();
}

export async function connectGmail(): Promise<void> {
  await requireAdmin();
  if (!gmailReady()) return;
  const state = randomBytes(24).toString("base64url");
  const secure = process.env.NODE_ENV === "production";
  (await cookies()).set("gmail_state", state, { httpOnly: true, secure, sameSite: "lax", maxAge: 600, path: "/api/gmail" });
  redirect(consentUrl(state));
}

export async function disconnectGmail(): Promise<string> {
  const { db } = await requireAdmin();
  await disconnect(db);
  refresh();
  return "Disconnected. No more emails are sent.";
}

/** Sends the owner the same letter a visitor gets. */
export async function testGmail(): Promise<string> {
  const { db } = await requireAdmin();
  const [{ name }, address] = await Promise.all([getSite(), connectedAddress(db)]);
  try {
    const mailbox = address && (await openMailbox(db, name));
    if (!mailbox) return "Connect your Gmail first.";
    await mailbox.send(thanksLetter({ name, email: mailbox.email }, "en", name));
    return `Sent to ${mailbox.email}. Have a look.`;
  } catch (error) {
    return `Not sent. ${error instanceof Error ? error.message : "Try again in a moment."}`;
  }
}
