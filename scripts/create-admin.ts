/** Creates the admin account, or sets a new password for it. Run in your own terminal: `pnpm admin:create` */
import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { PrismaNeon } from "@prisma/adapter-neon";
import { hashPassword } from "better-auth/crypto";
import { config } from "dotenv";
import { z } from "zod";
import { PrismaClient } from "../src/generated/prisma/client";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set in .env.local");
  if (!process.stdin.isTTY) throw new Error("Run this in a normal terminal window, so your password stays hidden");

  let hidden = false;
  const output = new Writable({ write: (chunk, _encoding, done) => (hidden || process.stdout.write(chunk), done()) });
  const prompt = createInterface({ input: process.stdin, output, terminal: true });
  const secret = async (question: string) => {
    process.stdout.write(question);
    hidden = true;
    const answer = await prompt.question("");
    hidden = false;
    process.stdout.write("\n");
    return answer;
  };

  const email = z.email().parse((await prompt.question("Email: ")).trim().toLowerCase());
  const password = await secret("Password (12 characters or more, not shown): ");
  if (password.length < 12 || password.length > 128) throw new Error("Use between 12 and 128 characters");
  if ((await secret("Same password again: ")) !== password) throw new Error("The passwords do not match");
  prompt.close();

  const db = new PrismaClient({ adapter: new PrismaNeon({ connectionString: process.env.DATABASE_URL }) });
  const hash = await hashPassword(password);
  const existing = await db.user.findUnique({ where: { email } });
  const id = existing?.id ?? randomUUID();
  await db.$transaction([
    db.user.upsert({
      where: { email },
      update: { role: "ADMIN" },
      create: { id, email, name: email.split("@")[0], emailVerified: true, role: "ADMIN" },
    }),
    db.account.deleteMany({ where: { userId: id, providerId: "credential" } }),
    db.account.create({ data: { id: randomUUID(), accountId: id, providerId: "credential", userId: id, password: hash } }),
    db.session.deleteMany({ where: { userId: id } }),
  ]);
  await db.$disconnect();
  console.log(existing ? "Password changed. Other sessions are signed out." : "Admin created. Sign in at /login");
}

main().catch((error) => {
  console.error(error instanceof z.ZodError ? "That is not a valid email address" : error.message);
  process.exit(1);
});
