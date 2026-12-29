import type { NextRequest } from "next/server";
import { db, databaseAvailable } from "@/lib/server/db";
import { activeDemoAccount } from "@/lib/server/demo-context";
import { scoreCandidate } from "@/lib/engine/matching";

export const runtime = "nodejs";
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const account = activeDemoAccount(request);
  if (account.role !== "buyer") return Response.json({ error: "Hanya Buyer dapat mencari pasokan." }, { status: 403 });
  const requirement = await db.materialRequirement.findFirst({ where: { id: (await params).id, buyerCompanyId: account.companyId } });
  if (!requirement) return Response.json({ error: "Kebutuhan tidak ditemukan." }, { status: 404 });
  if (requirement.status !== "ACTIVE") return Response.json({ error: "Aktifkan kebutuhan sebelum matching." }, { status: 409 });
  const listings = await db.wasteListing.findMany({ where: { status: "ACTIVE" }, include: { producerCompany: { select: { name: true } } } });
  const tariffs = await db.logisticsTariff.findMany({ where: { destinationCity: requirement.destinationCity } });
  const scored = listings.map((listing) => ({ listing, result: scoreCandidate(listing, requirement, tariffs.find((tariff) => tariff.originCity === listing.originCity) ?? null) }));
  await db.$transaction(async (tx) => {
    await tx.matchCandidate.deleteMany({ where: { requirementId: requirement.id } });
    if (scored.length) await tx.matchCandidate.createMany({ data: scored.map(({ listing, result }) => ({ requirementId: requirement.id, listingId: listing.id, hardFilterPassed: result.eligible, filterReasons: result.reasons, score: result.score, scoreBreakdown: result.breakdown, gaps: result.gaps })) });
  });
  const candidates = scored.filter(({ result }) => result.eligible).sort((a, b) => b.result.score - a.result.score).slice(0, 3).map(({ listing, result }) => ({ listingId: listing.id, producer: listing.producerCompany.name, title: listing.title, materialType: listing.materialType, quantity: listing.quantity, condition: listing.condition, originCity: listing.originCity, initialOfferPrice: listing.initialOfferPrice, score: result.score, breakdown: result.breakdown, gaps: result.gaps }));
  return Response.json({ candidates, excluded: scored.filter(({ result }) => !result.eligible).map(({ listing, result }) => ({ listingId: listing.id, reasons: result.reasons })) });
}
