import { db, databaseAvailable } from "@/lib/server/db";
import type { NextRequest } from "next/server";
import { activeDemoAccount } from "@/lib/server/demo-context";

export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const executed = await db.dealRoom.findMany({ where: { status: "EXECUTED" }, include: { economicSnapshots: { orderBy: { termsVersion: "desc" }, take: 1 } } });
  const metrics = executed.reduce((sum, deal) => {
    const economic = deal.economicSnapshots[0];
    if (economic && economic.termsVersion === deal.currentTermsVersion) {
      sum.materialDivertedKg += economic.quantity;
      sum.buyerEstimatedSavings += economic.buyerEstimatedSavings ?? 0;
      sum.producerNetBenefit += economic.producerNetBenefit;
    }
    return sum;
  }, { executedDeals: executed.length, materialDivertedKg: 0, buyerEstimatedSavings: 0, producerNetBenefit: 0 });
  const account = activeDemoAccount(request);
  const projected = account.role === "buyer"
    ? { executedDeals: metrics.executedDeals, materialDivertedKg: metrics.materialDivertedKg, buyerEstimatedSavings: metrics.buyerEstimatedSavings }
    : { executedDeals: metrics.executedDeals, materialDivertedKg: metrics.materialDivertedKg, producerNetBenefit: metrics.producerNetBenefit };
  return Response.json({ metrics: projected });
}
