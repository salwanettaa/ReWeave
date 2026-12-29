import type { NextRequest } from "next/server";
import { databaseAvailable } from "@/lib/server/db";
import { getPartyDeal } from "@/lib/server/deal-access";
import { renderDraft } from "@/app/api/demo-draft/route";

export const runtime = "nodejs";
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const { deal } = await getPartyDeal(request, (await params).id);
  if (!deal) return Response.json({ error: "Deal tidak ditemukan." }, { status: 404 });
  const requested = Number(request.nextUrl.searchParams.get("version") ?? deal.currentTermsVersion);
  const snapshot = deal.economicSnapshots.find((item) => item.termsVersion === requested);
  const draft = deal.agreementDrafts.find((item) => item.termsVersion === requested);
  if (!snapshot || !draft || draft.status === "VOID") return Response.json({ error: "Draft versi ini tidak ditemukan." }, { status: 404 });
  return renderDraft({ dealId: deal.id, termsVersion: requested, producer: deal.producerCompany.name, buyer: deal.buyerCompany.name, material: deal.listing.title, quantity: snapshot.quantity, unitPrice: snapshot.unitPrice, materialValue: snapshot.materialValue, logistics: snapshot.logisticsCost, processing: snapshot.processingCost, landed: snapshot.buyerLandedCost, cityFrom: deal.listing.originCity, cityTo: deal.requirement.destinationCity });
}
