// `pnpm db:seed` reseeds; `--if-empty` seeds only a fresh database (used on Railway start, so data survives redeploys).
import { db } from "./index";
import { users } from "./schema";
import { seed } from "./seed";

async function main() {
  const empty = (await db.select({ id: users.id }).from(users).limit(1)).length === 0;
  if (!process.argv.includes("--if-empty") || empty) await seed();
  else console.log("Database already seeded, skipping.");
}

main();
