import { updateTag } from "next/cache";
import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireAdmin, storage } = vi.hoisted(() => ({ requireAdmin: vi.fn(), storage: { writeMedia: vi.fn(), deleteMedia: vi.fn() } }));
vi.mock("@/lib/session", () => ({ requireAdmin }));
vi.mock("@/features/media/storage", () => ({ ...storage, mediaUrl: (key: string) => `/media/${key}` }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect ${to}`);
  },
}));

const actions = await import("./actions");

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

describe("access", () => {
  const all = Object.entries(actions) as unknown as [string, (...args: unknown[]) => Promise<unknown>][];

  it("covers every exported action", () => expect(all.length).toBeGreaterThanOrEqual(11));

  it.each(all)("%s stops anyone who is not the admin", async (_name, action) => {
    requireAdmin.mockRejectedValue(new Error("redirect /login"));
    // Actions take (form) or (previous, form)
    await expect(action.length === 2 ? action(null, form({ id: "1" })) : action(form({ id: "1" }))).rejects.toThrow("redirect /login");
    expect(storage.writeMedia).not.toHaveBeenCalled();
    expect(updateTag).not.toHaveBeenCalled();
  });
});

describe("savePost", () => {
  const updatedAt = new Date("2026-09-29T00:00:00Z");
  const current = {
    id: "p1",
    slug: "old",
    previousSlugs: ["older"],
    publishedAt: new Date("2026-09-01"),
    publishedBody: "Live",
    updatedAt,
    status: "PUBLISHED",
  };
  const post = { findUnique: vi.fn(), findFirst: vi.fn(), update: vi.fn(), create: vi.fn() };
  const tag = { upsert: vi.fn(({ create }) => ({ id: `tag-${create.slug}` })), deleteMany: vi.fn() };
  const postTag = { deleteMany: vi.fn(), create: vi.fn() };
  const series = { upsert: vi.fn(() => ({ id: "s1" })), deleteMany: vi.fn() };
  const withTables = (tables: object) => {
    const all = { ...tables, tag, postTag, series };
    return { ...all, $transaction: (run: (tx: unknown) => unknown) => run(all) };
  };
  const edit = { id: "p1", version: updatedAt.toISOString(), title: "Hello", slug: "old", body: "New text" };

  beforeEach(() => {
    vi.mocked(updateTag).mockClear();
    requireAdmin.mockResolvedValue({ db: withTables({ post }), user: { id: "u1" } });
    post.findUnique.mockReset().mockResolvedValue(current);
    post.findFirst.mockReset().mockResolvedValue(null);
    post.update.mockReset().mockImplementation(async ({ data }) => ({ ...current, ...data }));
    post.create.mockReset().mockImplementation(async ({ data }) => ({ id: "new1", ...data }));
  });

  it("keeps the live text when a draft is saved", async () => {
    const result = await actions.savePost(null, form({ ...edit, intent: "save" }));
    expect(result?.ok).toBe(true);
    const { data } = post.update.mock.calls[0][0];
    expect(data.body).toBe("New text");
    expect(data).not.toHaveProperty("publishedBody");
    expect(data).not.toHaveProperty("status");
  });

  it("publishes the text, keeps a version and refreshes the site", async () => {
    await actions.savePost(null, form({ ...edit, intent: "publish" }));
    const { data } = post.update.mock.calls[0][0];
    expect(data).toMatchObject({ status: "PUBLISHED", publishedBody: "New text", publishedAt: current.publishedAt });
    expect(data.revisions.create).toMatchObject({ body: "New text", authorId: "u1" });
    expect(updateTag).toHaveBeenCalledWith("posts");
    expect(updateTag).toHaveBeenCalledWith("post:old");
  });

  it("files a post under topics and a series, each only once", async () => {
    await actions.savePost(
      null,
      form({ ...edit, topics: "AI agents, ai  agents, Next.js, !!", series: "Rebuilding Anonify", seriesOrder: "2" }),
    );
    expect(postTag.create.mock.calls.map(([{ data }]) => data)).toEqual([
      { postId: "p1", tagId: "tag-ai-agents", order: 0 },
      { postId: "p1", tagId: expect.stringMatching(/^tag-next/), order: 1 },
    ]);
    expect(series.upsert.mock.calls[0]).toMatchObject([{ where: { slug: "rebuilding-anonify" }, create: { title: "Rebuilding Anonify" } }]);
    expect(post.update.mock.calls[0][0].data).toMatchObject({ seriesId: "s1", seriesOrder: 2 });
    await actions.savePost(null, form({ ...edit, series: "", seriesOrder: "2" }));
    expect(post.update.mock.calls[1][0].data).toMatchObject({ seriesId: null, seriesOrder: null });
    expect((await actions.savePost(null, form({ ...edit, seriesOrder: "two" })))?.errors).toHaveProperty("seriesOrder");
    expect((await actions.savePost(null, form({ ...edit, series: "!!" })))?.errors).toHaveProperty("series");
    expect(post.update).toHaveBeenCalledTimes(2);
  });

  it("remembers old addresses", async () => {
    await actions.savePost(null, form({ ...edit, slug: "new" }));
    expect(post.update.mock.calls[0][0].data).toMatchObject({ slug: "new", previousSlugs: ["older", "old"] });
    await actions.savePost(null, form({ ...edit, slug: "older" }));
    expect(post.update.mock.calls[1][0].data).toMatchObject({ slug: "older", previousSlugs: ["old"] });
  });

  it("refuses to overwrite a newer version, a taken address or an empty post", async () => {
    expect((await actions.savePost(null, form({ ...edit, version: "2020-01-01T00:00:00.000Z" })))?.ok).toBe(false);
    expect((await actions.savePost(null, form({ ...edit, body: " ", intent: "publish" })))?.errors).toHaveProperty("body");
    post.findFirst.mockResolvedValue({ id: "other" });
    expect((await actions.savePost(null, form(edit)))?.errors).toHaveProperty("slug");
    expect((await actions.savePost(null, form({ ...edit, slug: "Not OK" })))?.errors).toHaveProperty("slug");
    expect(post.update).not.toHaveBeenCalled();
  });

  it("publishes only when every picture and the cover are described, but saves drafts either way", async () => {
    const asset = { findUnique: vi.fn().mockResolvedValue({ alt: " " }) };
    requireAdmin.mockResolvedValue({ db: withTables({ post, asset }), user: { id: "u1" } });
    const body = '![](/media/a.webp "10x10")\n\n`![](code)`';
    expect((await actions.savePost(null, form({ ...edit, body, intent: "publish" })))?.errors?.body).toContain("A picture");
    const covered = { ...edit, body: "![A cat](/media/a.webp)", coverId: "c1", intent: "publish" };
    expect((await actions.savePost(null, form(covered)))?.message).toContain("cover");
    expect(post.update).not.toHaveBeenCalled();
    asset.findUnique.mockResolvedValue({ alt: "A cat" });
    expect((await actions.savePost(null, form(covered)))?.ok).toBe(true);
    expect((await actions.savePost(null, form({ ...edit, body })))?.ok).toBe(true);
  });

  it("does not publish a diagram that can't be drawn", async () => {
    const body = "```mermaid\nflowchart TD\n  A--\n```";
    expect((await actions.savePost(null, form({ ...edit, body, intent: "publish" })))?.errors?.body).toContain("Diagram 1, line 2");
    expect(post.update).not.toHaveBeenCalled();
    expect((await actions.savePost(null, form({ ...edit, body })))?.ok).toBe(true);
  });

  it("publishes German only when it is whole, and never wipes it by accident", async () => {
    const german = { "german.title": "Titel", "german.excerpt": "Kurz", "german.body": "Text" };
    const half = await actions.savePost(null, form({ ...edit, ...german, "german.body": " ", intent: "publish" }));
    expect(half?.errors).toHaveProperty(["german.body"]);
    expect(post.update).not.toHaveBeenCalled();

    await actions.savePost(null, form({ ...edit, ...german }));
    expect(post.update.mock.lastCall![0].data).toMatchObject({ german: { title: "Titel", body: "Text" } });
    expect(post.update.mock.lastCall![0].data).not.toHaveProperty("publishedGerman");

    await actions.savePost(null, form({ ...edit, ...german, intent: "publish" }));
    expect(post.update.mock.lastCall![0].data.publishedGerman).toEqual({ title: "Titel", excerpt: "Kurz", body: "Text" });

    await actions.savePost(null, form({ ...edit, intent: "publish" }));
    expect(post.update.mock.lastCall![0].data.german).toBeUndefined();
    expect(post.update.mock.lastCall![0].data.publishedGerman).toBeUndefined();
  });

  it("makes an address from the title of a new post", async () => {
    await expect(actions.savePost(null, form({ title: "Grüße aus Ilmenau!", body: "" }))).rejects.toThrow("redirect /admin/posts/new1");
    expect(post.create.mock.calls[0][0].data).toMatchObject({ slug: "grusse-aus-ilmenau", publishedAt: null });
  });
});

describe("saveProject", () => {
  it("keeps the texts it replaces, and only when they change", async () => {
    const updatedAt = new Date("2026-12-01T00:00:00Z");
    const texts = { title: "Old", tagline: "Line", summary: "Sum", role: "Dev", body: "Old text", german: null };
    const current = { id: "w1", slug: "work", previousSlugs: [], publishedAt: null, updatedAt, status: "DRAFT", ...texts };
    const projectRevision = { create: vi.fn(), deleteMany: vi.fn(), findMany: vi.fn().mockResolvedValue([{ id: "oldest" }]) };
    const tables = {
      project: {
        findUnique: vi.fn().mockResolvedValue(current),
        findFirst: vi.fn().mockResolvedValue(null),
        update: vi.fn(async ({ data }) => ({ ...current, ...data, german: null })),
      },
      projectTechnology: { deleteMany: vi.fn(), create: vi.fn() },
      projectRevision,
    };
    const db = { ...tables, $transaction: (run: (tx: unknown) => unknown) => run(tables) };
    requireAdmin.mockResolvedValue({ db, user: { id: "u1" } });
    const same = { id: "w1", version: updatedAt.toISOString(), intent: "save", slug: "work", stage: "LIVE", order: "0" };
    const fields = { title: "Old", tagline: "Line", summary: "Sum", role: "Dev", body: "Old text" };
    expect((await actions.saveProject(null, form({ ...same, ...fields })))?.ok).toBe(true);
    expect(projectRevision.create).not.toHaveBeenCalled();
    expect((await actions.saveProject(null, form({ ...same, ...fields, body: "New text" })))?.ok).toBe(true);
    expect(projectRevision.create).toHaveBeenCalledWith({ data: { projectId: "w1", snapshot: texts, authorId: "u1" } });
    expect(projectRevision.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["oldest"] } } });
  });
});

describe("saveSettings", () => {
  it("only accepts web addresses for profiles", async () => {
    const upsert = vi.fn();
    requireAdmin.mockResolvedValue({ db: { siteSettings: { upsert } } });
    const base = { name: "N", role: "R" };
    const bad = await actions.saveSettings(null, form({ ...base, socialLabel: "X", socialUrl: "javascript:alert(1)" }));
    expect(bad?.errors).toHaveProperty("socials");
    expect(upsert).not.toHaveBeenCalled();
    expect((await actions.saveSettings(null, form({ ...base, socialLabel: "", socialUrl: "" })))?.ok).toBe(true);
    expect(upsert.mock.calls[0][0].update.socials).toEqual([]);
  });
});

describe("images", () => {
  const url = "/media/library/a.webp";
  const picture = `![A cat](${url} "10x20 A cat")`;
  const post = {
    id: "p1",
    slug: "one",
    title: "My post",
    coverId: null,
    body: picture,
    publishedBody: picture,
    german: null,
    publishedGerman: null,
  };
  const project = { id: "w1", slug: "work", title: "My work", coverId: "a", body: null, german: { title: "T", body: `x ${picture}` } };
  const make = (posts: object[], projects: object[]) => {
    const tables = {
      asset: {
        findUnique: vi.fn().mockResolvedValue({ id: "a", url, posterUrl: null, alt: "A cat", altGerman: null }),
        delete: vi.fn(),
        update: vi.fn(),
      },
      post: { findMany: vi.fn().mockResolvedValue(posts), update: vi.fn() },
      project: { findMany: vi.fn().mockResolvedValue(projects), update: vi.fn() },
      postRevision: { findMany: vi.fn().mockResolvedValue([{ id: "r1", body: picture }]), update: vi.fn() },
      projectRevision: {
        findMany: vi.fn().mockResolvedValue([{ id: "v1", snapshot: { title: "T", body: picture, german: { body: picture } } }]),
        update: vi.fn(),
      },
    };
    const db = { ...tables, $transaction: vi.fn((run: (tx: unknown) => unknown) => run(tables)) };
    requireAdmin.mockResolvedValue({ db });
    return db;
  };
  const replacement = async () => {
    const data = form({ id: "a" });
    const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: "#4dff88" } })
      .png()
      .toBuffer();
    data.set("file", new File([new Uint8Array(png)], "New cat.png", { type: "image/png" }));
    return data;
  };
  beforeEach(() => {
    storage.writeMedia.mockReset();
    storage.deleteMedia.mockReset().mockResolvedValue(undefined);
  });

  it.each([
    ["a post", [post], []],
    ["a German text", [], [{ ...project, coverId: null }]],
    ["a cover", [], [{ ...project, german: null }]],
  ])("can't be deleted while %s uses them", async (_name, posts, projects) => {
    const db = make(posts, projects);
    expect((await actions.deleteImage(null, form({ id: "a" })))?.message).toContain("uses this image");
    expect(db.asset.delete).not.toHaveBeenCalled();
    expect(storage.deleteMedia).not.toHaveBeenCalled();
  });

  it("are deleted with their file when nothing uses them", async () => {
    make([{ ...post, body: "", publishedBody: null }], []);
    expect((await actions.deleteImage(null, form({ id: "a" })))?.ok).toBe(true);
    expect(storage.deleteMedia).toHaveBeenCalledWith("library/a.webp");
  });

  it("are replaced everywhere, with the new size and the old words", async () => {
    const db = make([post, { ...post, id: "p2", slug: "two", body: "", publishedBody: null }], [project]);
    const result = await actions.replaceImage(await replacement());
    if (!("image" in result)) throw new Error(result.error);
    expect(result.image).toMatchObject({ id: "a", width: 40, height: 30, alt: "A cat" });
    expect(result.image.url).toMatch(/^\/media\/library\/new-cat-[0-9a-f]{12}\.webp$/);
    const swapped = `![A cat](${result.image.url} "40x30 A cat")`;
    expect(db.post.update).toHaveBeenCalledOnce();
    expect(db.post.update.mock.calls[0][0]).toEqual({ where: { id: "p1" }, data: { body: swapped, publishedBody: swapped } });
    expect(db.project.update.mock.calls[0][0].data).toEqual({ body: null, german: { title: "T", body: `x ${swapped}` } });
    expect(db.postRevision.update.mock.calls[0][0].data.body).toBe(swapped);
    expect(db.projectRevision.update.mock.calls[0][0].data.snapshot).toEqual({ title: "T", body: swapped, german: { body: swapped } });
    expect(db.asset.update.mock.calls[0][0].data).not.toHaveProperty("alt");
    expect(updateTag).toHaveBeenCalledWith("post:one");
    expect(updateTag).toHaveBeenCalledWith("project:work");
    expect(storage.deleteMedia).toHaveBeenCalledWith("library/a.webp");
  });

  it("keep their old file when the change can't be saved, or the new one is no image", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const db = make([post], []);
    db.$transaction.mockRejectedValue(new Error("offline"));
    expect(await actions.replaceImage(await replacement())).toHaveProperty("error");
    const wrong = form({ id: "a" });
    wrong.set("file", new File(["<html>"], "x.png"));
    expect(await actions.replaceImage(wrong)).toHaveProperty("error");
    expect(storage.deleteMedia).not.toHaveBeenCalled();
  });
});

describe("the CV", () => {
  const siteSettings = { findUnique: vi.fn(), update: vi.fn(), updateMany: vi.fn(), upsert: vi.fn() };
  const file = (content: string, name = "x") => {
    const data = new FormData();
    data.set("file", new File([content], name));
    return data;
  };
  beforeEach(() => {
    storage.writeMedia.mockReset();
    storage.deleteMedia.mockReset().mockResolvedValue(undefined);
    siteSettings.update.mockReset();
    siteSettings.findUnique.mockReset().mockResolvedValue({ name: "Nabeel Wasif", cvUrl: "/media/cv/old.pdf" });
    requireAdmin.mockResolvedValue({ db: { siteSettings } });
  });

  it.each([
    ["%PDF-1.7 ...", "pdf"],
    ["PK\x03\x04 word/document.xml", "docx"],
  ])("takes %j, names it after the owner and removes the old one", async (content, type) => {
    const result = await actions.uploadCv(file(content, "whatever.exe"));
    expect(result).toEqual({ url: expect.stringMatching(new RegExp(`^/media/cv/nabeel-wasif-cv-[0-9a-f]{8}\\.${type}$`)) });
    expect(siteSettings.update.mock.calls[0][0].data).toEqual({ cvUrl: (result as { url: string }).url });
    expect(storage.deleteMedia).toHaveBeenCalledWith("cv/old.pdf");
    expect(updateTag).toHaveBeenCalledWith("site");
  });

  it.each([
    ["a web page", "<html>"],
    ["another zip", "PK\x03\x04 xl/workbook.xml"],
    ["a Word file with macros", "PK\x03\x04 word/document.xml word/vbaProject.bin"],
    ["something huge", `%PDF-${"x".repeat(4 * 1024 * 1024)}`],
  ])("refuses %s, whatever it is called", async (_name, content) => {
    expect(await actions.uploadCv(file(content, "cv.pdf"))).toHaveProperty("error");
    expect(storage.writeMedia).not.toHaveBeenCalled();
    expect(storage.deleteMedia).not.toHaveBeenCalled();
  });

  it("never deletes a file on another site, and survives saving the other settings", async () => {
    siteSettings.findUnique.mockResolvedValue({ cvUrl: "https://example.com/cv.pdf" });
    await actions.removeCv();
    expect(siteSettings.updateMany.mock.calls[0][0].data).toEqual({ cvUrl: null });
    expect(storage.deleteMedia).not.toHaveBeenCalled();
    await actions.saveSettings(null, form({ name: "N", role: "R" }));
    expect(siteSettings.upsert.mock.calls[0][0].update.cvUrl).toBeUndefined();
    await actions.saveSettings(null, form({ name: "N", role: "R", cvUrl: "" }));
    expect(siteSettings.upsert.mock.calls[1][0].update.cvUrl).toBeNull();
  });
});
