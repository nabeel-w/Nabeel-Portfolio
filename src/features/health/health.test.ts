import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getDb, put, del } = vi.hoisted(() => ({ getDb: vi.fn(), put: vi.fn(), del: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb }));
vi.mock("@vercel/blob", () => ({ put, del, get: vi.fn() }));
vi.mock("next/server", () => ({ connection: async () => {} }));

import { GET } from "@/app/api/health/route";
import type { PrismaClient } from "@/generated/prisma/client";
import { LEFT_OUT, restoreBackup, SAVED, takeBackup } from "./backup";
import { countError, describeError } from "./errors";
import { isLate, saveBackup } from "./nightly";

const now = new Date("2026-12-26T01:15:00Z");
const dims = { updateMany: vi.fn(), count: vi.fn(), upsert: vi.fn(), aggregate: vi.fn() };
const fake = { analyticsDailyDim: dims, $queryRawUnsafe: vi.fn() };
const db = fake as unknown as PrismaClient;
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("VERCEL_ENV", "production");
});

describe("backup", () => {
  /** A real Postgres in memory, built by the real migrations. */
  async function database() {
    const pg = new PGlite();
    for (const entry of readdirSync("prisma/migrations", { withFileTypes: true }))
      if (entry.isDirectory()) await pg.exec(readFileSync(`prisma/migrations/${entry.name}/migration.sql`, "utf8"));
    const $queryRawUnsafe = async (sql: string, ...values: unknown[]) => (await pg.query(sql, values)).rows;
    return { pg, client: { $queryRawUnsafe } as unknown as PrismaClient };
  }

  it("brings lost content back exactly, and leaves what is there alone", { timeout: 60_000 }, async () => {
    const [from, to] = [await database(), await database()];
    const tables = await from.pg.query<{ name: string }>("SELECT tablename AS name FROM pg_tables WHERE schemaname = 'public'");
    // A new table has to be put on one of the two lists
    expect(tables.rows.map((row) => row.name).sort()).toEqual([...SAVED, ...LEFT_OUT].sort());

    const fill = `
      INSERT INTO "Tag" ("id", "slug", "name", "updatedAt") VALUES ('t1', 'ai', 'KI & "Ärger"', now());
      INSERT INTO "Series" ("id", "slug", "title") VALUES ('s1', 'one', 'One');`;
    await from.pg.exec(fill);
    const post = await from.pg.query<{ column_name: string }>(
      `SELECT column_name FROM information_schema.columns WHERE table_name = 'Post' AND is_nullable = 'NO' AND column_default IS NULL`,
    );
    const required: Record<string, string> = { id: "p1", slug: "hello", title: "Hello", updatedAt: "2026-12-25T10:11:12.345Z" };
    const names = post.rows.map((row) => row.column_name);
    await from.pg.query(
      `INSERT INTO "Post" (${[...names, "german", "seriesId"].map((n) => `"${n}"`).join(", ")}) VALUES (${[...names, 0, 0].map((_, i) => `$${i + 1}`).join(", ")})`,
      [...names.map((name) => required[name] ?? "text"), JSON.stringify({ title: "Hallo 👋", body: "a\nb" }), "s1"],
    );
    await from.pg.exec(`INSERT INTO "PostTag" ("postId", "tagId") VALUES ('p1', 't1')`);

    const backup = JSON.parse(JSON.stringify(await takeBackup(from.client, now)));
    expect(Object.keys(backup.tables)).toEqual([...SAVED]);
    await to.pg.exec(`INSERT INTO "Tag" ("id", "slug", "name", "updatedAt") VALUES ('t1', 'ai', 'Newer name', now())`);
    expect(await restoreBackup(to.client, backup)).toMatchObject({ Tag: 0, Series: 1, Post: 1, PostTag: 1 });

    const read = (pg: PGlite) => pg.query('SELECT * FROM "Post"').then((result) => result.rows);
    expect(await read(to.pg)).toEqual(await read(from.pg));
    expect((await to.pg.query('SELECT "name" FROM "Tag"')).rows).toEqual([{ name: "Newer name" }]);
    expect(await restoreBackup(to.client, backup)).toMatchObject({ Series: 0, Post: 0 });
  });

  it("is saved privately at night, on the live site only", async () => {
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test");
    fake.$queryRawUnsafe.mockResolvedValue([{ Tag: [] }]);
    await saveBackup(db, now);
    expect(put).toHaveBeenCalledWith("backups/2026-12-26.json", expect.any(String), expect.objectContaining({ access: "private" }));
    expect(del.mock.calls[0][0]).toContain("backups/2026-11-26.json");
    expect(del.mock.calls[0][0]).not.toContain("backups/2026-11-27.json");
    expect(dims.upsert).toHaveBeenCalledOnce();
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(await saveBackup(db, now)).toHaveProperty("skipped");
    expect(put).toHaveBeenCalledOnce();
  });

  it("is late after two missed nights, but not before the first one", () => {
    expect(isLate(null, now)).toBe(false);
    expect(isLate(new Date("2026-12-24"), now)).toBe(false);
    expect(isLate(new Date("2026-12-22"), now)).toBe(true);
  });
});

describe("errors", () => {
  it("are described without anything a visitor typed", () => {
    const error = Object.assign(
      new Error('Invalid `create()`:\n{ email: "a@b.co" }\nNo row "Jane" for a@b.co at https://x.y/z, id 9f3 failed'),
      {
        code: "P2002",
      },
    );
    const text = describeError(error, "/blog/[slug]");
    expect(text).toMatch(/^\/blog\/\[slug\]: Error P2002 No row … for … at … id … failed$/);
    expect(describeError("secret", "/")).toBe("/: Error");
  });

  it("are counted once per kind and day, with a limit on kinds", async () => {
    dims.updateMany.mockResolvedValue({ count: 0 });
    dims.count.mockResolvedValue(0);
    await countError(db, new Error("boom"), "/", now);
    expect(dims.upsert.mock.calls[0][0].create).toEqual({ day: new Date("2026-12-26"), dim: "error", key: "/: Error boom", pageviews: 1 });
    dims.count.mockResolvedValue(50);
    await countError(db, new Error("other"), "/", now);
    dims.updateMany.mockResolvedValue({ count: 1 });
    await countError(db, new Error("boom"), "/", now);
    vi.stubEnv("VERCEL_ENV", "preview");
    await countError(db, new Error("boom"), "/", now);
    expect(dims.upsert).toHaveBeenCalledOnce();
    expect(dims.updateMany).toHaveBeenCalledTimes(3);
  });
});

describe("GET /api/health", () => {
  it("says whether things work, and not why", async () => {
    getDb.mockReturnValue(null);
    expect((await GET()).status).toBe(200);
    getDb.mockReturnValue(db);
    dims.aggregate.mockResolvedValue({ _max: { day: null } });
    expect(await (await GET()).json()).toEqual({ ok: true, database: "ok", backup: "ok" });
    dims.aggregate.mockResolvedValue({ _max: { day: new Date("2020-01-01") } });
    expect((await GET()).status).toBe(503);
    vi.spyOn(console, "error").mockImplementation(() => {});
    dims.aggregate.mockRejectedValue(new Error("password leaked"));
    const down = await GET();
    expect(down.status).toBe(503);
    expect(down.headers.get("cache-control")).toBe("no-store");
    expect(await down.json()).toEqual({ ok: false, database: "down", backup: "ok" });
  });
});
