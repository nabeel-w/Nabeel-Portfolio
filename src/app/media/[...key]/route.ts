import { readMedia } from "@/features/media/storage";

/** The only public door to the private store. The CDN and browsers keep each picture for a year, and documents for five minutes. */
export async function GET(_request: Request, { params }: RouteContext<"/media/[...key]">) {
  const { key } = await params;
  const file = await readMedia(key.join("/"));
  if (!file) return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
  const headers = { "Content-Type": file.contentType, "X-Content-Type-Options": "nosniff" };
  if (file.contentType.startsWith("image/"))
    return new Response(file.body, {
      headers: {
        ...headers,
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  // Browsers refuse to show a PDF in a sandbox. They run it in a viewer of their own, away from this site
  const pdf = file.contentType === "application/pdf";
  return new Response(file.body, {
    headers: {
      ...headers,
      "Cache-Control": "public, max-age=300",
      "Content-Disposition": `${pdf ? "inline" : "attachment"}; filename="${key.at(-1)}"`,
    },
  });
}
