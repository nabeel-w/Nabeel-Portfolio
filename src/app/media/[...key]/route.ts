import { readMedia } from "@/features/media/storage";

/** The only public door to the private store. The CDN and browsers keep each file for a year. */
export async function GET(_request: Request, { params }: RouteContext<"/media/[...key]">) {
  const file = await readMedia((await params).key.join("/"));
  if (!file) return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=60" } });
  return new Response(file.body, {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
