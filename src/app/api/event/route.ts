import { getSessionCookie } from "better-auth/cookies";
import { z } from "zod";
import { recordEvent } from "@/features/analytics/record";
import { getDb } from "@/lib/db";

const hit = z.object({
  type: z.enum(["PAGEVIEW", "POST_READ", "REPO_CLICK", "DEMO_CLICK", "OUTBOUND_CLICK", "CV_DOWNLOAD"]),
  path: z
    .string()
    .max(200)
    .regex(/^\/[\w\-/]*$/),
  referrer: z.string().max(2000).optional(),
  label: z.string().max(200).optional(),
  value: z.number().min(0).max(100).optional(),
});

const nothing = () => new Response(null, { status: 204 });

/** Always answers 204: a visitor's page never needs to know, and neither does anyone probing it. */
export async function POST(request: Request) {
  const { headers } = request;
  // Skips other sites and the signed-in owner
  if (headers.get("sec-fetch-site") !== "same-origin" || getSessionCookie(request)) return nothing();
  if (Number(headers.get("content-length") ?? 0) > 4000) return nothing();
  const parsed = hit.safeParse(await request.json().catch(() => null));
  const db = getDb();
  if (parsed.success && db) await recordEvent(db, headers, parsed.data).catch((error) => console.error("Event not saved", error));
  return nothing();
}
