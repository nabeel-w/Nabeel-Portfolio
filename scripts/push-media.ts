/** Copies the starting images in assets/media to the private Blob store. Safe to run again. */
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { config } from "dotenv";
import { usesBlob, writeMedia } from "../src/features/media/storage";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  if (!usesBlob()) throw new Error("Set BLOB_READ_WRITE_TOKEN in .env.local first");
  const root = "assets/media";
  for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || entry.name.startsWith(".")) continue;
    const file = path.join(entry.parentPath, entry.name);
    const key = path.relative(root, file).split(path.sep).join("/");
    await writeMedia(key, await readFile(file), { overwrite: true });
    console.log("stored", key);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
