import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { assertTestDatabaseUrl } from "./check-test-db.mjs";

assertTestDatabaseUrl(process.env.DATABASE_URL);

const prisma = path.resolve("node_modules/prisma/build/index.js");
function runPrisma(args) {
  const result = spawnSync(process.execPath, [prisma, ...args], { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const migrationsPath = path.resolve("prisma/migrations");
const migrationDirs = fs.existsSync(migrationsPath)
  ? fs.readdirSync(migrationsPath, { withFileTypes: true }).filter((entry) => entry.isDirectory())
  : [];

if (migrationDirs.length === 0) {
  console.log("No migration files yet; checking that the Prisma data model is empty.");
  runPrisma(["migrate", "diff", "--from-empty", "--to-schema-datamodel", "prisma/schema.prisma", "--exit-code"]);
} else {
  for (const dir of migrationDirs) {
    if (!fs.existsSync(path.join(migrationsPath, dir.name, "migration.sql"))) {
      throw new Error(`Migration ${dir.name} has no migration.sql.`);
    }
  }
  runPrisma(["migrate", "deploy"]);
  runPrisma(["migrate", "status"]);
}
