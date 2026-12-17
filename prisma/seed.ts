import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { AREAS } from "../src/lib/areas";

// Area list lives in src/lib/areas.ts (shared with the registration form).

async function main() {
  const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Set DIRECT_URL (or DATABASE_URL) in .env");

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    for (const [i, name] of AREAS.entries()) {
      await prisma.area.upsert({
        where: { name },
        update: { sortOrder: i },
        create: { name, sortOrder: i },
      });
    }
    console.log(`Seeded ${AREAS.length} areas. Create the admin with: npm run admin:create`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
