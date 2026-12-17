/**
 * Create or reset the admin account. Run it yourself:  npm run admin:create
 * The password is typed with hidden input, is never written to disk or shown, and is stored only as a hash.
 */
import "dotenv/config";
import readline from "node:readline";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword, passwordProblem } from "../src/lib/password";

function ask(question: string, hidden = false): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s: string) => {
        if (s.includes(question)) process.stdout.write(question);
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function main() {
  const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Set DIRECT_URL in .env first.");

  const emailInput = (await ask("Admin email [admin@dropdoner.com]: ")).trim().toLowerCase();
  const email = emailInput || "admin@dropdoner.com";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("That doesn't look like an email address.");

  let password = "";
  for (;;) {
    password = await ask("New password (typing is hidden): ", true);
    const problem = passwordProblem(password, email);
    if (problem) {
      console.log(problem);
      continue;
    }
    const again = await ask("Type it again: ", true);
    if (again === password) break;
    console.log("The two passwords don't match. Try again.");
  }

  const passwordHash = await hashPassword(password);
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    await prisma.coordinator.upsert({
      where: { email },
      update: { passwordHash, role: "ADMIN", isActive: true },
      create: { email, name: "Admin", role: "ADMIN", passwordHash },
    });
    console.log(`Done. ${email} can now sign in at /admin/login.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
