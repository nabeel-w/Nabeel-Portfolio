/**
 * Where uploaded media lives: a private Vercel Blob store, or folders on disk when none is configured.
 * Nothing here has a public address. Browsers only ever see /media/<key>, served by app/media.
 * Server code only. It has no "server-only" import because the seed script uses it too.
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, get, put } from "@vercel/blob";

const PREFIX = "media/";
const LOCAL = [".uploads", "assets/media"]; // uploads first, then the starting images kept in the repo

const types: Record<string, string> = {
  webp: "image/webp",
  png: "image/png",
  jpg: "image/jpeg",
  gif: "image/gif",
  avif: "image/avif",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export type StoredFile = { body: ReadableStream<Uint8Array> | Uint8Array<ArrayBuffer>; contentType: string };

/** The content type for a safe key such as "blog/cat-3f9a.webp", or null. Blocks traversal and unknown types (SVG, HTML). */
export function keyType(key: string): string | null {
  const match = /^(?:[a-z0-9][a-z0-9_-]*\/)*[a-z0-9][a-z0-9_-]*\.([a-z0-9]+)$/.exec(key);
  return (match && types[match[1]]) ?? null;
}

export const mediaUrl = (key: string) => `/media/${key}`;

/** On Vercel a linked store authenticates by itself (BLOB_STORE_ID). Elsewhere it needs the read-write token. */
export const usesBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

export async function readMedia(key: string): Promise<StoredFile | null> {
  const contentType = keyType(key);
  if (!contentType) return null;
  if (usesBlob()) {
    const result = await get(PREFIX + key, { access: "private" });
    return result?.statusCode === 200 ? { body: result.stream, contentType } : null;
  }
  for (const root of LOCAL) {
    try {
      return { body: new Uint8Array(await readFile(path.join(/* turbopackIgnore: true */ process.cwd(), root, key))), contentType };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  return null;
}

/** Keys are cached for a year, so give changed content a new key instead of overwriting. */
export async function writeMedia(key: string, data: Buffer, options: { overwrite?: boolean } = {}): Promise<void> {
  const contentType = keyType(key);
  if (!contentType) throw new Error(`Unsupported media key: ${key}`);
  if (usesBlob()) {
    await put(PREFIX + key, data, { access: "private", contentType, addRandomSuffix: false, allowOverwrite: options.overwrite ?? false });
    return;
  }
  if (process.env.VERCEL) throw new Error("No Blob store is connected to this deployment");
  const file = path.join(/* turbopackIgnore: true */ process.cwd(), LOCAL[0], key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, data, { flag: options.overwrite ? "w" : "wx" });
}

export async function deleteMedia(key: string): Promise<void> {
  if (!keyType(key)) throw new Error(`Unsupported media key: ${key}`);
  if (usesBlob()) await del(PREFIX + key);
  else await rm(path.join(/* turbopackIgnore: true */ process.cwd(), LOCAL[0], key), { force: true });
}
