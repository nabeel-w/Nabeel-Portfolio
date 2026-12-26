import { beforeEach, describe, expect, it, vi } from "vitest";

const blob = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));
vi.mock("@vercel/blob", () => blob);

import { GET } from "@/app/media/[...key]/route";
import { keyType, readMedia, writeMedia } from "./storage";

const request = (key: string) => GET(new Request("http://x"), { params: Promise.resolve({ key: key.split("/") }) });

beforeEach(() => {
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");
  vi.stubEnv("BLOB_STORE_ID", "");
  blob.get.mockReset();
  blob.put.mockReset();
});

it.each(["../.env.local", "a/../b.png", "/etc/passwd", ".env", "a.svg", "a.html", "a//b.png", "A.png", "a%2e.png", "", "constructor"])(
  "refuses the key %j",
  (key) => expect(keyType(key)).toBeNull(),
);

describe("with a private Blob store", () => {
  beforeEach(() => void vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test"));

  it("reads and writes privately, under the media prefix", async () => {
    blob.get.mockResolvedValue({ statusCode: 200, stream: new Response("x").body });
    await writeMedia("blog/a.webp", Buffer.from("x"));
    expect(blob.put).toHaveBeenCalledWith(
      "media/blog/a.webp",
      expect.anything(),
      expect.objectContaining({ access: "private", allowOverwrite: false }),
    );
    const response = await request("blog/a.webp");
    expect(blob.get).toHaveBeenCalledWith("media/blog/a.webp", { access: "private" });
    expect(response.headers.get("content-type")).toBe("image/webp");
    expect(response.headers.get("cache-control")).toContain("immutable");
  });

  it("shows a CV in the browser or downloads it, and lets go of it soon", async () => {
    blob.get.mockImplementation(async () => ({ statusCode: 200, stream: new Response("x").body }));
    const pdf = await request("cv/me-cv-1.pdf");
    expect(pdf.headers.get("content-disposition")).toBe('inline; filename="me-cv-1.pdf"');
    expect(pdf.headers.get("cache-control")).toBe("public, max-age=300");
    expect((await request("cv/me-cv-1.docx")).headers.get("content-disposition")).toMatch(/^attachment/);
  });

  it("answers 404 for a missing file, without caching it for long", async () => {
    blob.get.mockResolvedValue(null);
    const response = await request("blog/none.webp");
    expect(response.status).toBe(404);
    expect(response.headers.get("cache-control")).not.toContain("immutable");
  });

  it("never asks the store for an unsafe key", async () => {
    expect((await request("../secret.png")).status).toBe(404);
    expect(blob.get).not.toHaveBeenCalled();
  });
});

describe("without a store", () => {
  it("serves the starting images from the repo", async () => {
    expect((await readMedia("blog/anonify-journey.webp"))?.contentType).toBe("image/webp");
    expect(blob.get).not.toHaveBeenCalled();
  });

  it("refuses to write to a deployment's disk", async () => {
    vi.stubEnv("VERCEL", "1");
    await expect(writeMedia("a.png", Buffer.from("x"))).rejects.toThrow("No Blob store");
  });
});
