import type { NextRequest } from "next/server";
import { z } from "zod";
import { db, databaseAvailable } from "@/lib/server/db";
import { dealPartyWhere } from "@/lib/server/deal-access";

export const runtime = "nodejs";
const createDeal = z.object({ listingId: z.string().uuid(), requirementId: z.string().uuid() });

export async function GET(request: NextRequest) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const { where } = dealPartyWhere(request);
  const deals = await db.dealRoom.findMany({ where, orderBy: { updatedAt: "desc" }, include: { listing: { select: { title: true, quantity: true, originCity: true } }, producerCompany: { select: { name: true } }, buyerCompany: { select: { name: true } } } });
  return Response.json({ deals }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const { account } = dealPartyWhere(request);
  const parsed = createDeal.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "ID listing atau requirement tidak valid." }, { status: 400 });
  const { listingId, requirementId } = parsed.data;
  const match = await db.matchCandidate.findFirst({ where: { listingId, requirementId, hardFilterPassed: true }, include: { listing: true, requirement: true } });
  if (!match || match.listing.status !== "ACTIVE" || match.requirement.status !== "ACTIVE") return Response.json({ error: "Pasangan material belum lolos matching aktif." }, { status: 409 });
  if (account.companyId !== match.listing.producerCompanyId && account.companyId !== match.requirement.buyerCompanyId) return Response.json({ error: "Akses deal ditolak." }, { status: 403 });
  const existing = await db.dealRoom.findFirst({ where: { listingId, requirementId, status: { notIn: ["CANCELLED", "REJECTED", "FAILED", "EXPIRED"] } } });
  if (existing) return Response.json({ deal: existing });
  const deal = await db.dealRoom.create({ data: { listingId, requirementId, producerCompanyId: match.listing.producerCompanyId, buyerCompanyId: match.requirement.buyerCompanyId, status: "MATCHED" } });
  return Response.json({ deal }, { status: 201 });
}
