import type { NextRequest } from "next/server";
import { db } from "@/lib/server/db";
import { activeDemoAccount } from "@/lib/server/demo-context";

export function dealPartyWhere(request: NextRequest) {
  const account = activeDemoAccount(request);
  const where = account.role === "buyer"
    ? { buyerCompanyId: account.companyId }
    : { producerCompanyId: account.companyId };
  return { account, where };
}

export async function getPartyDeal(request: NextRequest, id: string) {
  const { account, where } = dealPartyWhere(request);
  const deal = await db.dealRoom.findFirst({ where: { id, ...where }, include: {
    listing: { select: { id: true, title: true, materialType: true, quantity: true, originCity: true, condition: true, contamination: true, askingPricePrivate: true, initialOfferPrice: true, preparationCost: true, disposalCostSaved: true } },
    requirement: { select: { id: true, title: true, destinationCity: true, minQty: true, maxQty: true, maxPricePrivate: true, processingCostPerKg: true, comparableAlternativeUnitCost: true } },
    producerCompany: { select: { name: true } }, buyerCompany: { select: { name: true } },
    offerVersions: { orderBy: { version: "asc" } }, agentMessages: { orderBy: [{ createdAt: "asc" }, { roundNumber: "asc" }] },
    toolLogs: { orderBy: { createdAt: "asc" } }, economicSnapshots: { orderBy: { termsVersion: "asc" } },
    approvals: { orderBy: { createdAt: "asc" }, select: { companyId: true, decision: true, termsVersion: true, createdAt: true } },
    costReview: true,
    agreementDrafts: { omit: { pdfBytes: true }, orderBy: { termsVersion: "asc" } },
  } });
  return { account, deal };
}
