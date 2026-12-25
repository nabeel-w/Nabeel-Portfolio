import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { getDb } from "@/lib/db";
import { env } from "@/lib/env";
import { siteUrl } from "@/lib/site-url";

/**
 * One owner, email and password. There is no way to register over the web:
 * accounts are only made by `pnpm admin:create`, run by someone who already holds the database URL.
 */
function createAuth() {
  const db = getDb();
  if (!db || !env.BETTER_AUTH_SECRET) return null;
  return betterAuth({
    baseURL: env.BETTER_AUTH_URL ?? siteUrl(),
    secret: env.BETTER_AUTH_SECRET,
    database: prismaAdapter(db, { provider: "postgresql" }),
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 12 },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
    rateLimit: { enabled: true, storage: "database", customRules: { "/sign-in/email": { window: 300, max: 5 } } },
    user: { additionalFields: { role: { type: "string", input: false } } },
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

/** Null until the database and secret are configured, so the public site can run without them. */
export const getAuth = () => (instance ??= createAuth());
