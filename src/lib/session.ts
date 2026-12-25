import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/lib/db";

const readSession = cache(async () => {
  // Read first, even when sign-in is not set up: it tells Next.js this can never be prerendered
  const requestHeaders = await headers();
  return getAuth()?.api.getSession({ headers: requestHeaders }) ?? null;
});

/** The real access check. Call it first in every admin page and server action; proxy.ts is only a shortcut. */
export async function requireAdmin() {
  const session = await readSession();
  const db = getDb();
  if (!db || session?.user.role !== "ADMIN") redirect("/login");
  return { user: session.user, db };
}
