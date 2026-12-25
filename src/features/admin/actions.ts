"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { z } from "zod";
import type { PrismaClient } from "@/generated/prisma/client";
import { invalidate } from "@/features/content/invalidate";
import { processImage, UploadError } from "@/features/media/process";
import { deleteMedia, mediaUrl, writeMedia } from "@/features/media/storage";
import { picturesWithoutAlt } from "@/lib/pictures";
import { readingMinutes } from "@/lib/reading";
import { requireAdmin } from "@/lib/session";
import { slugify } from "@/lib/slug";
import { type ActionState, milestoneSchema, postSchema, projectSchema, settingsSchema } from "./schemas";

// Every action below is a public endpoint. Each one must start with requireAdmin().

const done = (message: string, version?: Date): ActionState => ({ ok: true, message, version: version?.toISOString() });
const failed = (message: string, errors?: Record<string, string>): ActionState => ({ ok: false, message, errors });

function invalid(error: z.ZodError): ActionState {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[issue.path.join(".")] ??= issue.message;
  return failed("Nothing was saved yet. Check the marked fields.", errors);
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

/** Pictures need words before they go live, for people who can't see them. */
async function missingDescription(db: PrismaClient, { body, coverId }: { body: string; coverId: string | null }): Promise<ActionState> {
  const count = picturesWithoutAlt(body);
  if (count) {
    const what = count === 1 ? "A picture in the text has" : `${count} pictures in the text have`;
    return failed("Not published yet. Describe every picture first.", { body: `${what} no description. Click a picture to add one.` });
  }
  const cover = coverId ? await db.asset.findUnique({ where: { id: coverId }, select: { alt: true } }) : null;
  return cover && !cover.alt.trim() ? failed("Not published yet. The cover has no description. Add one under Images.") : null;
}

export async function savePost(_previous: ActionState, form: FormData): Promise<ActionState> {
  const { db, user } = await requireAdmin();
  const parsed = postSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);
  const { id, version, intent, slug: wanted, publishedAt, ...fields } = parsed.data;
  if (intent === "publish" && !fields.body.trim()) return failed("Write something before you publish.", { body: "The post is empty" });

  const undescribed = intent === "publish" && (await missingDescription(db, fields));
  if (undescribed) return undescribed;

  const current = id ? await db.post.findUnique({ where: { id } }) : null;
  if (id && (!current || current.updatedAt.toISOString() !== version)) return failed(STALE);
  const address = nextSlug(wanted, fields.title, current);
  const clash = await db.post.findFirst({
    where: { OR: [{ slug: address.slug }, { previousSlugs: { has: address.slug } }], ...(id && { NOT: { id } }) },
  });
  if (clash) return failed("That address is taken.", TAKEN);

  const data = {
    ...fields,
    ...address,
    ...publishFields(intent),
    publishedAt: publishedAt ?? current?.publishedAt ?? (intent === "publish" ? new Date() : null),
    ...(intent === "publish" && { publishedBody: fields.body, readingMinutes: readingMinutes(fields.body) }),
  };
  const revision =
    intent === "publish" && fields.body !== current?.publishedBody
      ? { revisions: { create: { title: fields.title, body: fields.body, authorId: user.id } } }
      : {};
  const saved = id
    ? await db.post.update({ where: { id }, data: { ...data, ...revision } })
    : await db.post.create({ data: { ...data, ...revision } });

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

export async function saveProject(_previous: ActionState, form: FormData): Promise<ActionState> {
  const { db } = await requireAdmin();
  const parsed = projectSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);
  const { id, version, intent, slug: wanted, technologies, ...fields } = parsed.data;

  const undescribed = intent === "publish" && (await missingDescription(db, fields));
  if (undescribed) return undescribed;

  const current = id ? await db.project.findUnique({ where: { id } }) : null;
  if (id && (!current || current.updatedAt.toISOString() !== version)) return failed(STALE);
  const address = nextSlug(wanted, fields.title, current);
  const clash = await db.project.findFirst({
    where: { OR: [{ slug: address.slug }, { previousSlugs: { has: address.slug } }], ...(id && { NOT: { id } }) },
  });
  if (clash) return failed("That address is taken.", TAKEN);

  const data = {
    ...fields,
    ...address,
    ...publishFields(intent),
    publishedAt: current?.publishedAt ?? (intent === "publish" ? new Date() : null),
  };
  const names = technologies.map((name) => ({ name, slug: slugify(name) })).filter((t) => t.slug);
  const saved = await db.$transaction(async (tx) => {
    const project = id ? await tx.project.update({ where: { id }, data }) : await tx.project.create({ data });
    await tx.projectTechnology.deleteMany({ where: { projectId: project.id } });
    for (const [order, tech] of [...new Map(names.map((t) => [t.slug, t])).values()].entries()) {
      // The group is not shown on the site yet, so new ones start in BACKEND
      const row = await tx.technology.upsert({ where: { slug: tech.slug }, update: {}, create: { ...tech, group: "BACKEND" } });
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
  const parsed = milestoneSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);
  const { id, ...data } = parsed.data;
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
  const parsed = settingsSchema.safeParse({ ...Object.fromEntries(form), socials });
  if (!parsed.success) {
    const state = invalid(parsed.error)!;
    const social = Object.entries(state.errors ?? {}).find(([key]) => key.startsWith("socials"));
    return social ? { ...state, errors: { ...state.errors, socials: social[1] } } : state;
  }
  await db.siteSettings.upsert({ where: { id: "site" }, update: parsed.data, create: { id: "site", ...parsed.data } });
  invalidate.site();
  return done("Saved. The site is updated.");
}

export type LibraryImage = { id: string; url: string; still: string | null; width: number; height: number; alt: string; filename: string };
export type UploadResult = { image: LibraryImage } | { error: string };

export async function uploadImage(form: FormData): Promise<UploadResult> {
  const { db } = await requireAdmin();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an image first." };
  try {
    const image = await processImage(Buffer.from(await file.arrayBuffer()));
    const filename = file.name.slice(0, 120);
    const base = `library/${slugify(filename.replace(/\.[^.]*$/, "")).slice(0, 48) || "image"}-${randomBytes(6).toString("hex")}`;
    const key = image.still ? `${base}-anim.webp` : `${base}.webp`;
    const stillKey = image.still && `${base}-still.webp`;
    await writeMedia(key, image.data);
    if (image.still && stillKey) await writeMedia(stillKey, image.still);
    const row = await db.asset.create({
      data: {
        kind: image.still ? "GIF" : "IMAGE",
        provider: "vercel-blob",
        providerKey: key,
        status: "READY",
        url: mediaUrl(key),
        posterUrl: stillKey && mediaUrl(stillKey),
        filename,
        mimeType: "image/webp",
        bytes: image.data.byteLength,
        width: image.width,
        height: image.height,
        blurDataUrl: image.blur,
      },
    });
    refresh();
    return { image: { id: row.id, url: mediaUrl(key), still: row.posterUrl, width: image.width, height: image.height, alt: "", filename } };
  } catch (error) {
    if (error instanceof UploadError) return { error: error.message };
    console.error("Upload failed", error);
    return { error: "The upload didn't go through. Try again in a moment." };
  }
}

export async function saveImageAlt(_previous: ActionState, form: FormData): Promise<ActionState> {
  const { db } = await requireAdmin();
  const alt = String(form.get("alt") ?? "")
    .trim()
    .slice(0, 300);
  await db.asset.updateMany({ where: { id: String(form.get("id")) }, data: { alt } });
  // Covers show this text
  invalidate.project();
  return done("Saved.");
}

export async function deleteImage(_previous: ActionState, form: FormData): Promise<ActionState> {
  const { db } = await requireAdmin();
  const asset = await db.asset.findUnique({ where: { id: String(form.get("id")) } });
  if (!asset?.url) return failed("That image is already gone.");
  const uses = { contains: asset.url };
  const [post, project] = await Promise.all([
    db.post.findFirst({ where: { OR: [{ coverId: asset.id }, { body: uses }, { publishedBody: uses }] }, select: { title: true } }),
    db.project.findFirst({ where: { OR: [{ coverId: asset.id }, { body: uses }] }, select: { title: true } }),
  ]);
  const used = post ?? project;
  if (used) return failed(`"${used.title}" uses this image. Take it out there first.`);
  await db.asset.delete({ where: { id: asset.id } });
  for (const url of [asset.url, asset.posterUrl]) if (url) await deleteMedia(url.replace(/^\/media\//, ""));
  refresh();
  return done("Deleted.");
}

export async function markMessage(form: FormData): Promise<void> {
  const { db } = await requireAdmin();
  await db.contactSubmission.updateMany({ where: { id: String(form.get("id")) }, data: { read: Boolean(form.get("read")) } });
  refresh();
}

export async function deleteMessage(form: FormData): Promise<void> {
  const { db } = await requireAdmin();
  await db.contactSubmission.deleteMany({ where: { id: String(form.get("id")) } });
  refresh();
}
