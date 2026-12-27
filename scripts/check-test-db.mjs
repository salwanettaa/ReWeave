import { fileURLToPath } from "node:url";
import path from "node:path";

export function assertTestDatabaseUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("DATABASE_URL must be a valid PostgreSQL URL for CI tests.");
  }

  const localHost = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !localHost ||
    url.pathname !== "/reweave_ci" ||
    url.username !== "reweave_ci" ||
    url.port !== "5432" ||
    url.searchParams.get("schema") !== "public"
  ) {
    throw new Error("Refusing to run tests or migrations outside the disposable local reweave_ci database.");
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    assertTestDatabaseUrl(process.env.DATABASE_URL);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
