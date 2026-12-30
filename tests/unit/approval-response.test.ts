import assert from "node:assert/strict";
import test from "node:test";
import { Prisma } from "../../src/generated/prisma/client";
import { approvalResponse } from "../../src/lib/server/approval-response";

test("approval retries only known rollback conflicts and returns JSON on exhaustion", async t => {
  const prismaError = new Prisma.PrismaClientKnownRequestError("conflict", { code: "P2034", clientVersion: "7" });
  const adapterError = (originalCode: string) => Object.assign(new Error("conflict"), {
    name: "DriverAdapterError", cause: { kind: "TransactionWriteConflict", originalCode },
  });
  const errors = [prismaError, adapterError("40001")];
  const transaction = t.mock.fn(async () => {
    if (errors.length) throw errors.shift();
    return { status: "EXECUTED" };
  });
  const success = await approvalResponse(transaction);
  assert.equal(success.status, 200);
  assert.equal((await success.json()).status, "EXECUTED");
  assert.equal(transaction.mock.callCount(), 3);
  errors.push(adapterError("40001"), prismaError, adapterError("40001"));
  const conflict = await approvalResponse(transaction);
  assert.equal(conflict.status, 409);
  assert.match((await conflict.json()).error, /ulangi/);
  assert.equal(transaction.mock.callCount(), 6);
  const other = adapterError("23505");
  errors.push(other);
  await assert.rejects(approvalResponse(transaction), error => error === other);
  assert.equal(transaction.mock.callCount(), 7);
});
