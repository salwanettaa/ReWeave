import type { NextRequest } from "next/server";
import { db, databaseAvailable } from "@/lib/server/db";
import { activeDemoAccount } from "@/lib/server/demo-context";
import { listingInput } from "@/lib/server/listing-schema";
import { z } from "zod";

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
  const body = await request.json().catch(() => null);
  const metadata = z.object({
    sourceFileName: z.string().trim().min(1).max(255).optional(),
    sourceFileType: z.string().trim().min(1).max(40).optional(),
    fieldConfidence: z.record(z.string(), z.number().min(0).max(100)).optional(),
  }).safeParse(body);
  const parsed = listingInput.safeParse(body);
  if (!parsed.success) return Response.json({ error: "Data material tidak valid.", issues: parsed.error.issues }, { status: 400 });
  const listing = await db.wasteListing.create({ data: { ...parsed.data, producerCompanyId: account.companyId, status: "NEEDS_REVIEW", documents: { create: { fileName: metadata.success ? metadata.data.sourceFileName ?? "Input manual" : "Input manual", fileType: metadata.success ? metadata.data.sourceFileType ?? "MANUAL" : "MANUAL", parsedPayload: parsed.data, fieldConfidence: metadata.success ? metadata.data.fieldConfidence ?? { material: 100, composition: 100, quantity: 100, condition: 100, city: 100 } : { material: 100, composition: 100, quantity: 100, condition: 100, city: 100 }, reviewStatus: "PENDING" } } } });
  return Response.json({ listing }, { status: 201 });
}
