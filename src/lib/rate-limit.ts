import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";

/** Counts one use of `key` and says whether it is allowed. One statement, so parallel requests can't slip past. */
export async function allow(db: PrismaClient, key: string, max: number, seconds: number, now = Date.now()): Promise<boolean> {
  const start = BigInt(now - seconds * 1000);
  const [row] = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "rate_limit" ("id", "key", "count", "lastRequest") VALUES (gen_random_uuid()::text, ${key}, 1, ${BigInt(now)})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "rate_limit"."lastRequest" < ${start} THEN 1 ELSE "rate_limit"."count" + 1 END,
      "lastRequest" = CASE WHEN "rate_limit"."lastRequest" < ${start} THEN ${BigInt(now)} ELSE "rate_limit"."lastRequest" END
    RETURNING "count"`;
  return row.count <= max;
}
