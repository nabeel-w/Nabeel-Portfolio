import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: [".env.local", ".env"], quiet: true });

/** Migrations need Neon's direct host, so a pooled URL has its `-pooler` suffix removed. */
const url = (process.env.DIRECT_URL || process.env.DATABASE_URL || "").replace("-pooler.", ".");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: { url },
});
