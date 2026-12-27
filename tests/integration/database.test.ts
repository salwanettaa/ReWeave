import assert from "node:assert/strict";
import test from "node:test";
import { PrismaClient } from "@prisma/client";
import { assertTestDatabaseUrl } from "../../scripts/check-test-db.mjs";

test("Prisma can query the disposable PostgreSQL database after migration deployment", async () => {
  assertTestDatabaseUrl(process.env.DATABASE_URL);
  const prisma = new PrismaClient();
  try {
    const rows = await prisma.$queryRaw<Array<{ value: number }>>`SELECT 1 AS value`;
    assert.equal(rows[0]?.value, 1);
  } finally {
    await prisma.$disconnect();
  }
});
