import assert from "node:assert/strict";
import test from "node:test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";
import { assertTestDatabaseUrl } from "../../scripts/check-test-db.mjs";

test("Prisma can query the disposable PostgreSQL database after migration deployment", async () => {
  const databaseUrl = process.env.DATABASE_URL;
  assertTestDatabaseUrl(databaseUrl);
  if (!databaseUrl) throw new Error("DATABASE_URL is required for the integration test.");
  const adapter = new PrismaPg({ connectionString: databaseUrl });
  const prisma = new PrismaClient({ adapter });
  try {
    const rows = await prisma.$queryRaw<Array<{ value: number }>>`SELECT 1 AS value`;
    assert.equal(rows[0]?.value, 1);
  } finally {
    await prisma.$disconnect();
  }
});
