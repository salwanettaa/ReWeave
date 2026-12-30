import { Prisma } from "@/generated/prisma/client";

function isWriteConflict(error: unknown) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) return error.code === "P2034";
  if (!(error instanceof Error) || error.name !== "DriverAdapterError") return false;
  const cause = error.cause;
  return !!cause && typeof cause === "object" &&
    "kind" in cause && cause.kind === "TransactionWriteConflict" &&
    "originalCode" in cause && cause.originalCode === "40001";
}

type Decision = { status: string; error?: undefined } | { status: 404 | 409; error: string };

export async function approvalResponse(decide: () => Promise<Decision>) {
  // Both conflict forms signal a rolled-back transaction, including at COMMIT.
  for (let attempt = 1; ; attempt++) {
    try {
      const result = await decide();
      if (typeof result.error === "string") return Response.json({ error: result.error }, { status: result.status });
      return Response.json(result);
    } catch (error) {
      if (!isWriteConflict(error)) throw error;
      if (attempt >= 3) return Response.json({ error: "Approval bersamaan, silakan ulangi." }, { status: 409 });
    }
  }
}
