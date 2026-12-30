import { db, databaseAvailable } from "@/lib/server/db";
import type { NextRequest } from "next/server";
import { dealPartyWhere } from "@/lib/server/deal-access";

export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const { account, where } = dealPartyWhere(request);
  const executed = await db.dealRoom.findMany({
    where: { ...where, status: "EXECUTED" },
    select: {
      currentTermsVersion: true,
      economicSnapshots: {
        select: { termsVersion: true, quantity: true, buyerEstimatedSavings: true, producerNetBenefit: true },
      },
    },
  });
  const metrics = executed.reduce((sum, deal) => {
    const economic = deal.economicSnapshots.find(item => item.termsVersion === deal.currentTermsVersion);
    if (economic) {
      sum.materialDivertedKg += economic.quantity;
      sum.buyerEstimatedSavings += economic.buyerEstimatedSavings ?? 0;
      sum.producerNetBenefit += economic.producerNetBenefit;
    }
    return sum;
  }, { executedDeals: executed.length, materialDivertedKg: 0, buyerEstimatedSavings: 0, producerNetBenefit: 0 });
  const projected = account.role === "buyer"
    ? { executedDeals: metrics.executedDeals, materialDivertedKg: metrics.materialDivertedKg, buyerEstimatedSavings: metrics.buyerEstimatedSavings }
    : { executedDeals: metrics.executedDeals, materialDivertedKg: metrics.materialDivertedKg, producerNetBenefit: metrics.producerNetBenefit };
  return Response.json({ metrics: projected }, { headers: { "Cache-Control": "private, no-store" } });
}
