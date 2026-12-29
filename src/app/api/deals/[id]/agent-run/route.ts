import type { NextRequest } from "next/server";
import { databaseAvailable, db } from "@/lib/server/db";
import { activeDemoAccount } from "@/lib/server/demo-context";
import { prepareTerms } from "@/lib/server/deal-terms";

export const runtime = "nodejs";
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const account = activeDemoAccount(request);
  const deal = await db.dealRoom.findUnique({ where: { id: (await params).id }, include: { listing: true, requirement: true } });
  if (!deal || (account.companyId !== deal.producerCompanyId && account.companyId !== deal.buyerCompanyId)) return Response.json({ error: "Deal tidak ditemukan." }, { status: 404 });
  if (deal.status !== "MATCHED" || deal.currentTermsVersion !== 0) return Response.json({ error: "Negosiasi telah dijalankan atau deal tidak siap." }, { status: 409 });
  const started = Date.now();
  const finish = async (status: "FAILED" | "NEEDS_INFORMATION", reason: string) => {
    await db.dealRoom.updateMany({ where: { id: deal.id, status: "MATCHED" }, data: { status, closeReason: reason } });
    return Response.json({ status, reason });
  };
  if (deal.listing.condition === "NEEDS_SORTING" || deal.listing.contamination.toLowerCase().includes("belum")) return finish("NEEDS_INFORMATION", "Inspeksi kualitas atau kontaminasi diperlukan.");
  if (deal.requirement.acceptableCondition === "GRADE_A_NEW_OFFCUT" && deal.listing.condition !== "GRADE_A_NEW_OFFCUT") return finish("FAILED", "Kualitas di bawah syarat Buyer.");
  if (deal.listing.askingPricePrivate > deal.requirement.maxPricePrivate) return finish("FAILED", "Batas harga kedua pihak tidak bertemu.");
  const proposed = deal.listing.initialOfferPrice;
  const agreed = Math.max(deal.listing.askingPricePrivate, Math.min(proposed, deal.requirement.maxPricePrivate));
  const result = await prepareTerms(deal, deal.listing, deal.requirement, agreed, "PRODUCER_AGENT", "Penawaran kebijakan deterministik; perlu persetujuan dua manusia.");
  if (typeof result.error === "string") return finish("FAILED", result.error);
  await db.agentMessage.createMany({ data: [
    { dealId: deal.id, roundNumber: 1, agentRole: "PRODUCER_AGENT", message: "Material tersedia untuk ditinjau. Harga penawaran awal diajukan.", structuredOffer: { unitPrice: proposed }, requestedAction: "evaluate_offer", status: "COMPLETE" },
    { dealId: deal.id, roundNumber: 2, agentRole: "BUYER_AGENT", message: "Kebutuhan, ongkir, dan biaya proses diperiksa dengan kalkulasi sistem.", structuredOffer: { unitPrice: agreed }, requestedAction: "review_terms", status: "COMPLETE" },
    { dealId: deal.id, roundNumber: 3, agentRole: "SYSTEM", message: "Draft siap untuk persetujuan kedua pihak setelah inspeksi kualitas.", requestedAction: "human_approval", status: "COMPLETE" },
  ] });
  await db.toolExecutionLog.create({ data: { dealId: deal.id, agentRole: "SYSTEM", llmProvider: "deterministic-demo", toolName: "calculate_buyer_total_cost", sanitizedInput: { quantity: result.economics.quantityKg, unitPrice: agreed }, sanitizedOutput: { buyerLandedCost: result.economics.buyerLandedCost, buyerEstimatedSavings: result.economics.buyerEstimatedSavings }, durationMs: Date.now() - started, success: true } });
  return Response.json({ status: "PENDING_APPROVAL", termsVersion: result.version, provider: "deterministic-demo" });
}
