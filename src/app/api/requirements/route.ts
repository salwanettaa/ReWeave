import type { NextRequest } from "next/server";
import { db, databaseAvailable } from "@/lib/server/db";
import { activeDemoAccount } from "@/lib/server/demo-context";
import { requirementInput } from "@/lib/server/requirement-schema";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const account = activeDemoAccount(request);
  if (account.role !== "buyer") return Response.json({ error: "Hanya akun Buyer dapat melihat kebutuhan privat." }, { status: 403 });
  const requirements = await db.materialRequirement.findMany({ where: { buyerCompanyId: account.companyId }, orderBy: { createdAt: "desc" } });
  return Response.json({ requirements });
}

export async function POST(request: NextRequest) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const account = activeDemoAccount(request);
  if (account.role !== "buyer") return Response.json({ error: "Hanya akun Buyer dapat membuat kebutuhan." }, { status: 403 });
  const parsed = requirementInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data kebutuhan tidak valid.", issues: parsed.error.issues }, { status: 400 });
  const requirement = await db.materialRequirement.create({ data: { ...parsed.data, buyerCompanyId: account.companyId } });
  return Response.json({ requirement }, { status: 201 });
}
