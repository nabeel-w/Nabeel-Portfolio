import type { Instrumentation } from "next";

/** Every error the server didn't handle. Next.js logs it as well. */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, { routePath }) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const [{ getDb }, { countError }] = await Promise.all([import("@/lib/db"), import("@/features/health/errors")]);
  const db = getDb();
  // When the database itself is down there is nowhere to count, and the log has it
  if (db) await countError(db, error, routePath).catch((failure) => console.error("Error not counted", failure));
};
