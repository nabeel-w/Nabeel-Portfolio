import { PrismaNeon } from "@prisma/adapter-neon";
import { config } from "dotenv";
import * as german from "../src/content/german";
import { Prisma, PrismaClient } from "../src/generated/prisma/client";

config({ path: [".env.local", ".env"], quiet: true });

/** Copies the German texts in src/content/german.ts into rows that have none. What was written in the admin stays. */
async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  const db = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });
  const empty = { equals: Prisma.DbNull };
  const filled = { site: 0, stages: 0, images: 0, projects: 0, posts: 0 };

  filled.site = (await db.siteSettings.updateMany({ where: { id: "site", german: empty }, data: { german: german.site } })).count;
  for (const [organisation, data] of Object.entries(german.stages))
    filled.stages += (await db.milestone.updateMany({ where: { organisation, german: empty }, data: { german: data } })).count;
  for (const [providerKey, altGerman] of Object.entries(german.imageAlts))
    filled.images += (await db.asset.updateMany({ where: { providerKey, altGerman: null }, data: { altGerman } })).count;
  for (const [slug, data] of Object.entries(german.projects))
    filled.projects += (await db.project.updateMany({ where: { slug, german: empty }, data: { german: data } })).count;
  for (const [slug, data] of Object.entries(german.posts))
    filled.posts += (
      await db.post.updateMany({
        where: { slug, german: empty, publishedGerman: empty },
        data: { german: data, publishedGerman: data },
      })
    ).count;

  console.log("Filled in:", filled);
  await db.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
