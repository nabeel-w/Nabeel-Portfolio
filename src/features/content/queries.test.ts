import { cacheTag } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getDb } = vi.hoisted(() => ({ getDb: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb }));

const { getPost, getPosts, getProject, getProjects, getSite, getStages } = await import("./queries");

describe("without a database", () => {
  beforeEach(() => void getDb.mockReturnValue(null));

  it("serves fallback content for every query", async () => {
    expect((await getSite()).name).toBe("Nabeel Wasif");
    expect((await getProjects())[0]).toMatchObject({ slug: "anonify", technologies: expect.arrayContaining(["TypeScript"]) });
    expect((await getPosts()).map((p) => p.slug)[0]).toBe("journey-of-a-file-through-anonify");
  });

  it("lists posts newest first and links them to their project", async () => {
    const posts = await getPosts();
    expect(posts.map((p) => p.publishedAt)).toEqual(
      posts
        .map((p) => p.publishedAt)
        .toSorted()
        .reverse(),
    );
    expect(posts.every((p) => p.project?.slug === "anonify")).toBe(true);
  });

  it("marks one current and one upcoming stage", async () => {
    const states = (await getStages()).map((s) => s.state);
    expect(states.filter((s) => s === "now")).toHaveLength(1);
    expect(states.filter((s) => s === "next")).toHaveLength(1);
  });

  it("returns null for unknown slugs and tags each entry", async () => {
    expect(await getProject("nope")).toBeNull();
    expect(await getPost("nope")).toBeNull();
    expect(cacheTag).toHaveBeenCalledWith("project:nope");
    expect(cacheTag).toHaveBeenCalledWith("post:nope");
  });
});

describe("in German", () => {
  it("has a translation of everything that ships with the site", async () => {
    getDb.mockReturnValue(null);
    const [site, projects, posts, stages] = await Promise.all([getSite("de"), getProjects("de"), getPosts("de"), getStages("de")]);
    expect(site.role).toBe("Softwareentwickler");
    expect([...projects, ...posts].filter((item) => item.lang !== "de")).toEqual([]);
    expect(stages.every((s) => ["Indien", "Deutschland"].includes(s.country))).toBe(true);
    expect((await getPosts())[0]).toMatchObject({ lang: "en", hasGerman: true });
  });

  it("falls back to the whole English post when the German one is missing or half done", async () => {
    const row = {
      slug: "a",
      title: "A",
      excerpt: "",
      publishedBody: "Hi",
      publishedAt: new Date(),
      updatedAt: new Date(),
      project: null,
      tags: [],
      series: null,
    };
    const whole = { title: "Ä", excerpt: "Kurz", body: "Hallo" };
    const rows = [null, { ...whole, body: "" }, whole].map((publishedGerman) => ({ ...row, publishedGerman }));
    getDb.mockReturnValue({ post: { findMany: vi.fn().mockResolvedValue(rows) } });
    expect((await getPosts("de")).map((p) => [p.lang, p.title, p.body])).toEqual([
      ["en", "A", "Hi"],
      ["en", "A", "Hi"],
      ["de", "Ä", "Hallo"],
    ]);
  });
});

describe("with a database", () => {
  it("only asks for published posts whose date has passed", async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    getDb.mockReturnValue({ post: { findMany } });
    await getPosts();
    expect(findMany.mock.calls[0][0].where).toMatchObject({
      status: "PUBLISHED",
      publishedBody: { not: null },
      publishedAt: { lte: expect.any(Date) },
    });
  });

  it("hides the link to an unpublished project", async () => {
    const row = {
      slug: "a",
      title: "A",
      excerpt: null,
      publishedBody: "Hi",
      readingMinutes: null,
      publishedAt: new Date(),
      updatedAt: new Date(),
      project: { slug: "x", title: "X", status: "DRAFT" },
      tags: [{ tag: { slug: "ai", name: "AI" } }],
      series: { slug: "s", title: "S" },
      seriesOrder: 2,
    };
    getDb.mockReturnValue({ post: { findMany: vi.fn().mockResolvedValue([row]) } });
    const [post] = await getPosts();
    expect(post.project).toBeNull();
    expect(post).toMatchObject({ topics: [{ slug: "ai", name: "AI" }], series: { slug: "s", title: "S", order: 2 } });
  });

  it("does not hide database errors", async () => {
    getDb.mockReturnValue({ project: { findMany: vi.fn().mockRejectedValue(new Error("down")) } });
    await expect(getProjects()).rejects.toThrow("down");
  });
});
