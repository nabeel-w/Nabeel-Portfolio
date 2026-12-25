import "server-only";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "@/generated/prisma/client";
import { env } from "@/lib/env";

const store = globalThis as unknown as { prisma?: PrismaClient };

/** Null when no database is configured, so the site can build from fallback content. */
export function getDb(): PrismaClient | null {
  if (!env.DATABASE_URL) return null;
  store.prisma ??= new PrismaClient({ adapter: new PrismaNeon({ connectionString: env.DATABASE_URL }) });
  return store.prisma;
}
