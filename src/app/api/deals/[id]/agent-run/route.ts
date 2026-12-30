import { costView } from "@/lib/server/cost-view";
import type { NextRequest } from "next/server";
import { databaseAvailable, db } from "@/lib/server/db";
import { activeDemoAccount } from "@/lib/server/demo-context";
import { createAdvisor } from "@/lib/server/agent-provider";
import { negotiate } from "@/lib/server/negotiation";
import { persistTrace, prepareTerms } from "@/lib/server/deal-terms";

export const runtime = "nodejs";
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const account = activeDemoAccount(request);
  const deal = await db.dealRoom.findUnique({ where: { id: (await params).id }, include: { listing: true, requirement: true } });
  if (!deal || (account.companyId !== deal.producerCompanyId && account.companyId !== deal.buyerCompanyId)) return Response.json({ error: "Deal tidak ditemukan." }, { status: 404 });
  if (deal.status !== "MATCHED" || deal.currentTermsVersion !== 0) return Response.json({ error: "Negosiasi telah dijalankan atau deal tidak siap." }, { status: 409 });
  const tariff = await db.logisticsTariff.findFirst({
    where: { originCity: deal.listing.originCity, destinationCity: deal.requirement.destinationCity },
    orderBy: { tariffVersion: "desc" },
  });
  const advisor = createAdvisor({ gemini: process.env.GEMINI_API_KEY, groq: process.env.GROQ_API_KEY });
  const run = await negotiate(deal, tariff, advisor);
  const { trace, status, provider } = run;
  if (run.status !== "PENDING_APPROVAL") {
    const costs = "economics" in run ? run.economics : undefined;

    const saved = await db.$transaction(async tx => {
      const changed = await tx.dealRoom.updateMany({
        where: { id: deal.id, status: "MATCHED", currentTermsVersion: 0 },
        data: { status, closeReason: run.reason, roundCount: trace.rounds },
      });
      if (!changed.count) return false;
      if (costs) {
        const { quantityKg, ...amounts } = costs;
        await tx.costReview.create({ data: { dealId: deal.id, quantity: quantityKg, ...amounts } });
      }
      await persistTrace(tx, trace);
      return true;
    });
    if (!saved) return Response.json({ error: "Deal sudah berubah." }, { status: 409 });
    return Response.json({ status, reason: run.reason, provider, costReview: costs && costView({ ...costs, quantity: costs.quantityKg }, 0, account.role) });
  }
  const result = await prepareTerms(deal, deal.listing, deal.requirement, run.unitPrice, run.proposer,
    "Hasil negosiasi agen dengan inspeksi dan persetujuan kedua pihak.", trace);
  if (result.error) return Response.json({ error: result.error }, { status: 409 });
  return Response.json({ status, termsVersion: result.version, provider });
}
