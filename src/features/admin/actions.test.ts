import { updateTag } from "next/cache";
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
  const edit = { id: "p1", version: updatedAt.toISOString(), title: "Hello", slug: "old", body: "New text" };

  beforeEach(() => {
    vi.mocked(updateTag).mockClear();
    requireAdmin.mockResolvedValue({ db: { post }, user: { id: "u1" } });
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
    requireAdmin.mockResolvedValue({ db: { post, asset }, user: { id: "u1" } });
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

describe("deleteImage", () => {
  it("keeps an image that is still used", async () => {
    const asset = { findUnique: vi.fn().mockResolvedValue({ id: "a", url: "/media/library/a.webp", posterUrl: null }), delete: vi.fn() };
    const none = { findFirst: vi.fn().mockResolvedValue(null) };
    requireAdmin.mockResolvedValue({ db: { asset, post: { findFirst: vi.fn().mockResolvedValue({ title: "My post" }) }, project: none } });
    expect((await actions.deleteImage(null, form({ id: "a" })))?.message).toContain("My post");
    expect(asset.delete).not.toHaveBeenCalled();
    requireAdmin.mockResolvedValue({ db: { asset, post: none, project: none } });
    expect((await actions.deleteImage(null, form({ id: "a" })))?.ok).toBe(true);
    expect(storage.deleteMedia).toHaveBeenCalledWith("library/a.webp");
  });
});
