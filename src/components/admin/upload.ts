import { replaceImage, type UploadResult, uploadImage } from "@/features/admin/actions";

const LIMIT = 3.8 * 1024 * 1024;

/** Phone photos are often over the request limit, so large stills are made smaller before they are sent. */
async function shrink(file: File): Promise<File> {
  if (file.size <= LIMIT || file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
  return blob ? new File([blob], file.name, { type: blob.type }) : file;
}

/** With `replaces`, the file takes the place of that image. */
export async function sendImage(original: File, replaces?: string): Promise<UploadResult> {
  if (!original.type.startsWith("image/")) return { error: `${original.name} is not an image.` };
  const file = await shrink(original);
  if (file.size > LIMIT) return { error: `${original.name} is over 4 MB. Use a smaller or shorter one.` };
  const form = new FormData();
  form.set("file", file);
  if (replaces) form.set("id", replaces);
  return (replaces ? replaceImage(form) : uploadImage(form)).catch(() => ({
    error: "The upload didn't go through. Check your connection and try again.",
  }));
}
