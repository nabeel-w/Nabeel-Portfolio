import { get } from "@vercel/blob";
import { PrismaNeon } from "@prisma/adapter-neon";
import { config } from "dotenv";
import { type Backup, backupKey, restoreBackup, SAVED } from "../src/features/health/backup";
import { PrismaClient } from "../src/generated/prisma/client";

config({ path: [".env.local", ".env"], quiet: true });

/** pnpm backup:restore 2026-12-26 shows what the backup holds. Add --write to put missing rows back. Rows that exist stay as they are. */
async function main() {
  const [day, flag] = process.argv.slice(2);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day ?? "")) throw new Error("Say which day, like: pnpm backup:restore 2026-12-26");
  const file = await get(backupKey(new Date(day)), { access: "private" });
  if (file?.statusCode !== 200) throw new Error(`There is no backup from ${day}`);
  const backup = (await new Response(file.stream).json()) as Backup;
  console.log(`Taken ${backup.takenAt}`);
  console.table(Object.fromEntries(SAVED.map((table) => [table, backup.tables[table]?.length ?? 0])));
  if (flag !== "--write") return console.log("Nothing was changed. Add --write to put missing rows back.");

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set");
  const db = new PrismaClient({ adapter: new PrismaNeon({ connectionString }) });
  console.log("Rows put back:", await db.$transaction((tx) => restoreBackup(tx, backup), { timeout: 60_000 }));
  await db.$disconnect();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
