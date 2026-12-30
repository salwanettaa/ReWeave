import { costView } from "@/lib/server/cost-view";
import type { NextRequest } from "next/server";
import type { AgreementDraft, CostReview } from "@/generated/prisma/client";
import type { AgentEntry, Listing, Requirement } from "@/lib/demo";
import { db, databaseAvailable } from "@/lib/server/db";
import { demoAccounts } from "@/lib/server/demo-context";
import { dealPartyWhere } from "@/lib/server/deal-access";

export const runtime = "nodejs";

const demoIdByCompanyId = new Map(
  Object.entries(demoAccounts).map(([demoId, account]) => [account.companyId, demoId])
);

function uiCondition(value: string) {
  if (value === "GRADE_A_NEW_OFFCUT") return "Grade A";
  if (value === "NEEDS_SORTING") return "Grade C";
  return "Baik / minor sort";
}

function mapRequirement(row: {
  id: string; buyerCompanyId: string; title: string; targetMaterial: string;
  acceptedAlternatives: string[]; compositionMinPct: number; compositionMaxPct: number;
  acceptableCondition: string; minQty: number; maxQty: number; maxPricePrivate?: number;
  destinationCity: string; deliveryRadiusKm: number; processingCostPerKg: number;
  comparableAlternativeUnitCost: number | null; status: string;
}, includePrivate: boolean): Requirement {
  return {
    id: row.id,
    companyId: demoIdByCompanyId.get(row.buyerCompanyId) ?? "buyer-nusantara",
    title: row.title,
    material: row.targetMaterial,
    composition: `${row.compositionMinPct}–${row.compositionMaxPct}% ${row.targetMaterial}`,
    acceptedAlternatives: row.acceptedAlternatives,
    cottonMinPct: row.compositionMinPct,
    cottonMaxPct: row.compositionMaxPct,
    minQty: row.minQty,
    maxQty: row.maxQty,
    condition: uiCondition(row.acceptableCondition),
    city: row.destinationCity,
    radius: row.deliveryRadiusKm,
    maxPrice: includePrivate ? (row.maxPricePrivate ?? 0) : 0,
    alternativePrice: includePrivate ? (row.comparableAlternativeUnitCost ?? 0) : 0,
    processing: row.processingCostPerKg,
    status: row.status === "PAUSED" ? "PAUSED" : "ACTIVE",
  };
}

function mapListing(row: {
  id: string; title: string; materialType: string; composition: string;
  quantity: number; condition: string; originCity: string; askingPricePrivate?: number;
  initialOfferPrice: number; status: string; contamination: string;
  documents?: Array<{ fileName: string; fieldConfidence: unknown }>;
}, includePrivate: boolean): Listing {
  const confidence = row.documents?.[0]?.fieldConfidence;
  const fieldConfidence = confidence && typeof confidence === "object" && !Array.isArray(confidence)
    ? confidence as Listing["fieldConfidence"]
    : undefined;
  const values = fieldConfidence ? Object.values(fieldConfidence).filter((value): value is number => typeof value === "number") : [];
  return {
    id: row.id,
    title: row.title,
    material: row.materialType,
    composition: row.composition,
    quantity: row.quantity,
    condition: uiCondition(row.condition),
    city: row.originCity,
    askingPrice: includePrivate ? (row.askingPricePrivate ?? row.initialOfferPrice) : row.initialOfferPrice,
    status: row.status === "ACTIVE" ? "ACTIVE" : "NEEDS_REVIEW",
    source: row.documents?.[0]?.fileName ?? "Database · input manual",
    confidence: values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 100,
    contamination: row.contamination,
    fieldConfidence,
  };
}

function mapDeal(row: {
  id: string; listingId: string; requirementId: string; status: string;
  currentTermsVersion: number; closeReason: string | null;
  listing: Parameters<typeof mapListing>[0]; requirement: Parameters<typeof mapRequirement>[0];
  offerVersions: Array<{ version: number; unitPrice: number }>;
  agreementDrafts: Array<Omit<AgreementDraft, "pdfBytes">>;
  costReview: CostReview | null;
  agentMessages: Array<{ status: string; agentRole: string; message: string; requestedAction: string; structuredOffer: unknown }>;
  approvals: Array<{ companyId: string; termsVersion: number; decision: string }>;
  economicSnapshots: Array<{
    termsVersion: number; quantity: number; unitPrice: number; materialValue: number;
    logisticsCost: number; processingCost: number; buyerLandedCost: number;
    comparableAlternativeCost: number | null; buyerEstimatedSavings: number | null;
    producerNetBenefit: number;
  }>;
}, role: "buyer" | "producer") {
  const listing = mapListing(row.listing, role === "producer");
  const requirement = mapRequirement(row.requirement, role === "buyer");
  const status = row.status === "NEEDS_INFORMATION" ? "NEEDS_INFORMATION" : row.status === "NEEDS_HUMAN" ? "NEEDS_HUMAN" : row.status === "EXECUTED" ? "EXECUTED"
    : row.status === "REJECTED" ? "REJECTED"
      : ["FAILED", "NO_MATCH", "CANCELLED", "EXPIRED"].includes(row.status) ? "FAILED"
        : row.status === "PENDING_APPROVAL" ? "PENDING_APPROVAL" : "MATCHED";
  const currentApprovals = row.approvals.filter((item) => item.termsVersion === row.currentTermsVersion);
  const approved = (companyId: string) => currentApprovals.some((item) => item.companyId === companyId && item.decision === "APPROVED");
  const latestOffer = row.offerVersions.find((offer) => offer.version === row.currentTermsVersion);
  const snapshot = row.economicSnapshots.find((item) => item.termsVersion === row.currentTermsVersion);
  const entries: AgentEntry[] = row.agentMessages.map((message) => {
    const offer = message.structuredOffer && typeof message.structuredOffer === "object"
      ? message.structuredOffer as Record<string, unknown>
      : undefined;
    const agent: AgentEntry["agent"] = message.agentRole === "BUYER_AGENT" ? "Buyer Agent"
      : message.agentRole === "PRODUCER_AGENT" ? "Producer Agent" : "System";
    return { agent, status: message.status,
      ...(typeof offer?.termsVersion === "number" ? { termsVersion: offer.termsVersion } : {}),
      text: message.message, tool: message.requestedAction, ...(typeof offer?.unitPrice === "number" ? { price: offer.unitPrice } : {}) };
  });
  const economic = snapshot ? costView(snapshot, snapshot.termsVersion, role)
    : row.costReview ? costView(row.costReview, 0, role) : undefined;
  return {
    listing,
    requirement,
    deal: {
      id: row.id,
      listingId: row.listingId,
      requirementId: row.requirementId,
      status,
      termsVersion: row.currentTermsVersion,
      ...(latestOffer ? { agreedPrice: latestOffer.unitPrice } : {}),
      approvedProducer: approved(demoAccounts["producer-maju"].companyId),
      approvedBuyer: approved(demoAccounts["buyer-nusantara"].companyId) || approved(demoAccounts["buyer-sofa"].companyId) || approved(demoAccounts["buyer-kreasi"].companyId),
      entries, agreementDrafts: row.agreementDrafts,
      ...(row.closeReason ? { reason: row.closeReason } : {}),
      ...(economic ? { economic } : {}),
    },
  };
}

export async function GET(request: NextRequest) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  try {
    const { account, where } = dealPartyWhere(request);
    const isBuyer = account.role === "buyer";
    const [ownedRequirements, ownedListings, publicRequirements, publicListings, deals] = await Promise.all([
      isBuyer ? db.materialRequirement.findMany({ where: { buyerCompanyId: account.companyId }, orderBy: { createdAt: "desc" } }) : Promise.resolve([]),
      isBuyer ? Promise.resolve([]) : db.wasteListing.findMany({ where: { producerCompanyId: account.companyId }, orderBy: { createdAt: "desc" }, include: { documents: { select: { fileName: true, fieldConfidence: true } } } }),
      isBuyer ? Promise.resolve([]) : db.materialRequirement.findMany({ where: { status: "ACTIVE" }, orderBy: { createdAt: "desc" } }),
      isBuyer ? db.wasteListing.findMany({ where: { status: "ACTIVE" }, orderBy: { createdAt: "desc" } }) : Promise.resolve([]),
      db.dealRoom.findMany({
        where,
        orderBy: { updatedAt: "desc" },
        include: {
          listing: { include: { documents: { select: { fileName: true, fieldConfidence: true } } } },
          requirement: true,
          offerVersions: { orderBy: { version: "asc" }, select: { version: true, unitPrice: true } },
          costReview: true,
          agreementDrafts: { omit: { pdfBytes: true }, orderBy: { termsVersion: "asc" } },
          agentMessages: { orderBy: [{ createdAt: "asc" }, { roundNumber: "asc" }], select: { status: true, agentRole: true, message: true, requestedAction: true, structuredOffer: true } },
          approvals: { select: { companyId: true, termsVersion: true, decision: true } },
          economicSnapshots: { orderBy: { termsVersion: "asc" } },
        },
      }),
    ]);

    const mappedDeals = deals.map((row) => mapDeal(row, account.role));
    const mapRequirementById = new Map<string, Requirement>();
    const mapListingById = new Map<string, Listing>();
    for (const row of ownedRequirements) mapRequirementById.set(row.id, mapRequirement(row, true));
    for (const row of publicRequirements) mapRequirementById.set(row.id, mapRequirement(row, false));
    for (const row of ownedListings) mapListingById.set(row.id, mapListing(row, true));
    for (const row of publicListings) mapListingById.set(row.id, mapListing(row, false));
    for (const item of mappedDeals) {
      mapRequirementById.set(item.requirement.id, item.requirement);
      mapListingById.set(item.listing.id, item.listing);
    }

    const state = {
      companyId: account.id,
      requirements: [...mapRequirementById.values()],
      listings: [...mapListingById.values()],
      deals: mappedDeals.map((item) => item.deal),
    };
    return Response.json({ mode: "database", state }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("GET /api/workspace failed:", error);
    return Response.json(
      { error: "Database gagal dimuat. Pastikan migrasi Prisma terbaru dan seed sudah dijalankan." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
