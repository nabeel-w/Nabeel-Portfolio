import "server-only";
import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const MAX_FRAMES = 300;

export class UploadError extends Error {}

export type Processed = { data: Buffer; width: number; height: number; still: Buffer | null; blur: string };

/** A few pixels as text, shown until the real picture has loaded. */
async function tiny(picture: Buffer) {
  const small = await sharp(picture).resize({ width: 16, height: 16, fit: "inside" }).webp({ quality: 40 }).toBuffer();
  return `data:image/webp;base64,${small.toString("base64")}`;
}

/**
 * Turns an upload into WebP that is safe to publish. Re-encoding drops everything that isn't pixels,
 * including the GPS position phones write into photos. SVG is refused because it can carry scripts.
 */
export async function processImage(input: Buffer): Promise<Processed> {
  if (input.byteLength > MAX_UPLOAD_BYTES) throw new UploadError("That file is over 4 MB. Use a smaller one.");
  const options = { animated: true, limitInputPixels: 100_000_000 };
  // An empty file throws straight away, a broken one rejects
  const meta = input.byteLength
    ? await sharp(input, options)
        .metadata()
        .catch(() => null)
    : null;
  if (!meta || !["jpeg", "png", "webp", "gif", "avif", "heif"].includes(meta.format ?? ""))
    throw new UploadError("Use a JPEG, PNG, WebP, AVIF or GIF. iPhone HEIC photos need exporting as JPEG first.");

  try {
    if ((meta.pages ?? 1) > 1) {
      if (meta.pages! > MAX_FRAMES) throw new UploadError(`That animation has ${meta.pages} frames. Keep it under ${MAX_FRAMES}.`);
      const size = { width: 1200, withoutEnlargement: true };
      const data = await sharp(input, options).resize(size).webp({ quality: 72, effort: 4 }).toBuffer();
      if (data.byteLength > MAX_UPLOAD_BYTES)
        throw new UploadError("That animation is still over 4 MB after compression. Make it shorter.");
      const still = await sharp(input).resize(size).webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
      return { data, width: still.info.width, height: still.info.height, still: still.data, blur: await tiny(still.data) };
    }
    const { data, info } = await sharp(input, options)
      .rotate()
      .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer({ resolveWithObject: true });
    return { data, width: info.width, height: info.height, still: null, blur: await tiny(data) };
  } catch (error) {
    if (error instanceof UploadError) throw error;
    throw new UploadError("That image is damaged or too large to read.");
  }
}
