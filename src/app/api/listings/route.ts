import type { NextRequest } from "next/server";
import { db, databaseAvailable } from "@/lib/server/db";
import { activeDemoAccount } from "@/lib/server/demo-context";
import { listingInput } from "@/lib/server/listing-schema";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const account = activeDemoAccount(request);
  if (account.role !== "producer") return Response.json({ error: "Hanya akun Producer dapat melihat listing privat." }, { status: 403 });
  const listings = await db.wasteListing.findMany({ where: { producerCompanyId: account.companyId }, orderBy: { createdAt: "desc" }, include: { documents: { select: { id: true, fileName: true, fileType: true, fieldConfidence: true, reviewStatus: true } } } });
  return Response.json({ listings });
}

export async function POST(request: NextRequest) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const account = activeDemoAccount(request);
  if (account.role !== "producer") return Response.json({ error: "Hanya akun Producer dapat membuat listing." }, { status: 403 });
  const parsed = listingInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data material tidak valid.", issues: parsed.error.issues }, { status: 400 });
  const listing = await db.wasteListing.create({ data: { ...parsed.data, producerCompanyId: account.companyId, status: "NEEDS_REVIEW", documents: { create: { fileName: "Input manual", fileType: "MANUAL", parsedPayload: { source: "user" }, fieldConfidence: { material: 100, composition: 100, quantity: 100, condition: 100, city: 100 }, reviewStatus: "PENDING" } } } });
  return Response.json({ listing }, { status: 201 });
}
