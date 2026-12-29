import type { NextRequest } from "next/server";
import { db, databaseAvailable } from "@/lib/server/db";
import { activeDemoAccount } from "@/lib/server/demo-context";
import { scoreCandidate } from "@/lib/engine/matching";

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const account = activeDemoAccount(request);
  if (account.role !== "producer") return Response.json({ error: "Hanya akun Producer dapat menjalankan discovery." }, { status: 403 });
  const { id } = await params;
  const listing = await db.wasteListing.findFirst({ where: { id, producerCompanyId: account.companyId } });
  if (!listing) return Response.json({ error: "Listing tidak ditemukan." }, { status: 404 });
  if (listing.status !== "ACTIVE") return Response.json({ error: "Konfirmasi listing sebelum matching." }, { status: 409 });
  const requirements = await db.materialRequirement.findMany({ where: { status: "ACTIVE" }, include: { buyerCompany: { select: { name: true, city: true } } } });
  const tariffs = await db.logisticsTariff.findMany({ where: { originCity: listing.originCity } });
  const scored = requirements.map((requirement) => {
    const tariff = tariffs.find((item) => item.destinationCity === requirement.destinationCity) ?? null;
    return { requirement, match: scoreCandidate(listing, requirement, tariff) };
  });
  await db.$transaction(async (tx) => {
    await tx.matchCandidate.deleteMany({ where: { listingId: listing.id } });
    if (scored.length) await tx.matchCandidate.createMany({ data: scored.map(({ requirement, match }) => ({ listingId: listing.id, requirementId: requirement.id, hardFilterPassed: match.eligible, filterReasons: match.reasons, score: match.score, scoreBreakdown: match.breakdown, gaps: match.gaps })) });
  });
  const candidates = scored.filter((item) => item.match.eligible).sort((a, b) => b.match.score - a.match.score).slice(0, 3).map(({ requirement, match }) => ({ requirementId: requirement.id, buyer: requirement.buyerCompany.name, city: requirement.destinationCity, title: requirement.title, minQty: requirement.minQty, maxQty: requirement.maxQty, score: match.score, breakdown: match.breakdown, gaps: match.gaps }));
  const excluded = scored.filter((item) => !item.match.eligible).map(({ requirement, match }) => ({ requirementId: requirement.id, buyer: requirement.buyerCompany.name, reasons: match.reasons }));
  return Response.json({ candidates, excluded });
}
