import { costView } from "@/lib/server/cost-view";
import type { NextRequest } from "next/server";
import { databaseAvailable } from "@/lib/server/db";
import { getPartyDeal } from "@/lib/server/deal-access";

export const runtime = "nodejs";
function omitKeys<T extends object, K extends keyof T>(value: T, keys: readonly K[]): Omit<T, K> {
  return Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key as K))) as Omit<T, K>;
}
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const { account, deal } = await getPartyDeal(request, (await params).id);
  const headers = { "Cache-Control": "private, no-store" };
  if (!deal) return Response.json({ error: "Deal tidak ditemukan." }, { status: 404, headers });
  // Earlier runs also stored buyer savings in log JSON. Project only public fields.
  const projectLog = (value: unknown) => {
    if (!value || typeof value !== "object") return {};
    return Object.fromEntries(Object.entries(value).filter(([key, field]) =>
      (["roundNumber", "quantity", "landedCost", "processingCost", "logisticsCost", "buyerLandedCost"].includes(key) &&
        typeof field === "number") || (["approvalRequired", "viable"].includes(key) && typeof field === "boolean")));
  };
  const toolLogs = deal.toolLogs.map(log => ({
    ...log, sanitizedInput: projectLog(log.sanitizedInput), sanitizedOutput: projectLog(log.sanitizedOutput),
  }));
  const economicSnapshots = deal.economicSnapshots.map((snapshot) => account.role === "buyer"
    ? omitKeys(snapshot, ["producerNetBenefit"])
    : omitKeys(snapshot, ["comparableAlternativeCost", "buyerEstimatedSavings"]));
  const listing = account.role === "producer"
    ? deal.listing
    : omitKeys(deal.listing, ["askingPricePrivate", "preparationCost", "disposalCostSaved"]);
  const requirement = account.role === "buyer"
    ? deal.requirement
    : omitKeys(deal.requirement, ["maxPricePrivate", "comparableAlternativeUnitCost"]);
  return Response.json({ deal: { ...deal, costReview: deal.costReview ? costView(deal.costReview, 0, account.role) : undefined, listing, requirement, economicSnapshots, toolLogs } }, { headers });
}
