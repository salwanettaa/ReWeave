import assert from "node:assert/strict";
import test from "node:test";
import { assertTestDatabaseUrl } from "../../scripts/check-test-db.mjs";

const databaseUrl = "postgresql://reweave_ci:local-only@127.0.0.1:5432/reweave_ci?schema=public";

test("test database guard accepts only the disposable local database", () => {
  assert.doesNotThrow(() => assertTestDatabaseUrl(databaseUrl));
  for (const value of [
    "postgresql://reweave_ci:secret@db.example.com:5432/reweave_ci?schema=public",
    "postgresql://reweave_ci:secret@localhost:5432/production?schema=public",
    "postgresql://other:secret@localhost:5432/reweave_ci?schema=public",
    "mysql://reweave_ci:secret@localhost:5432/reweave_ci?schema=public",
  ]) {
    assert.throws(() => assertTestDatabaseUrl(value), /Refusing/);
  }
});

test("test database guard rejects missing or malformed URLs without echoing credentials", () => {
  for (const value of [undefined, "not-a-url", "postgresql://secret:secret@localhost"]) {
    assert.throws(() => assertTestDatabaseUrl(value), (error: Error) => {
      assert.doesNotMatch(error.message, /secret/);
      return true;
    });
  }
});
