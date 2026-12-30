import { createHash } from "node:crypto";
import { generatePdf } from "./draft";
import type { Trace } from "./negotiation";
import { Prisma, type DealRoom, type MaterialRequirement, type WasteListing } from "@/generated/prisma/client";
import { db } from "@/lib/server/db";
import { calculateEconomics } from "@/lib/engine/economics";

export async function persistTrace(tx: Prisma.TransactionClient, trace: Trace) {
  await tx.agentMessage.createMany({ data: trace.messages });
  if (trace.logs.length) await tx.toolExecutionLog.createMany({ data: trace.logs });
}

export async function prepareTerms(deal: DealRoom, listing: WasteListing, requirement: MaterialRequirement, unitPrice: number, proposerRole: "PRODUCER_AGENT" | "BUYER_AGENT" | "HUMAN_OVERRIDE", rationale: string, trace?: Trace) {
  const tariff = await db.logisticsTariff.findFirst({ where: { originCity: listing.originCity, destinationCity: requirement.destinationCity }, orderBy: { tariffVersion: "desc" } });
  if (!tariff) return { error: "Tarif logistik belum tersedia." } as const;
  const quantity = Math.min(listing.quantity, requirement.maxQty);
  if (quantity < requirement.minQty) return { error: "Kuantitas tidak memenuhi kebutuhan Buyer." } as const;
  if (unitPrice < listing.askingPricePrivate || unitPrice > requirement.maxPricePrivate) return { error: "Harga di luar batas kebijakan salah satu pihak." } as const;
  const economics = calculateEconomics({ quantityKg: quantity, unitPrice, logisticsRatePerKg: tariff.ratePerKg, logisticsMinCharge: tariff.minCharge, processingCostPerKg: requirement.processingCostPerKg, comparableAlternativeUnitCost: requirement.comparableAlternativeUnitCost, preparationCost: listing.preparationCost, disposalCostSaved: listing.disposalCostSaved });
  if (economics.buyerEstimatedSavings !== null && economics.buyerEstimatedSavings < 0) return { error: "Total biaya Buyer melebihi alternatif pembanding.", review: economics } as const;
  try {
    const version = deal.currentTermsVersion + 1;
    const parties = await db.dealRoom.findUniqueOrThrow({ where: { id: deal.id }, select: {
      producerCompany: { select: { name: true } }, buyerCompany: { select: { name: true } },
    } });
    const pdfBytes = await generatePdf({
      dealId: deal.id, termsVersion: version, producer: parties.producerCompany.name,
      buyer: parties.buyerCompany.name, material: listing.title, quantity, unitPrice,
      materialValue: economics.materialValue, logistics: economics.logisticsCost,
      processing: economics.processingCost, landed: economics.buyerLandedCost,
      cityFrom: listing.originCity, cityTo: requirement.destinationCity,
    });
    const pdfSha256 = createHash("sha256").update(pdfBytes).digest("hex");
    await db.$transaction(async (tx) => {
      const updated = await tx.dealRoom.updateMany({ where: { id: deal.id, currentTermsVersion: deal.currentTermsVersion, status: trace ? deal.status : { in: ["MATCHED", "NEGOTIATING", "PENDING_APPROVAL", "NEEDS_INFORMATION", "NEEDS_HUMAN"] } }, data: { currentTermsVersion: version, status: trace ? "AGREED" : "PENDING_APPROVAL", closeReason: null, roundCount: trace?.rounds ?? Math.min(deal.roundCount + 1, deal.maxRounds) } });
      if (updated.count !== 1) throw new Error("STALE_TERMS");
      if (trace) {
        await persistTrace(tx, {
          ...trace,
          messages: trace.messages.map(message => message.requestedAction === "accept_offer"
            ? { ...message, status: "AGREED", structuredOffer: { unitPrice, termsVersion: version } }
            : message),
        });
      }
      await tx.costReview.deleteMany({ where: { dealId: deal.id } });
      await tx.approval.updateMany({ where: { dealId: deal.id, decision: "APPROVED" }, data: { decision: "INVALIDATED" } });
      await tx.offerVersion.updateMany({ where: { dealId: deal.id, status: "ACCEPTED" }, data: { status: "SUPERSEDED" } });
      await tx.agreementDraft.updateMany({ where: { dealId: deal.id, status: "READY_FOR_APPROVAL" }, data: { status: "VOID" } });
      await tx.offerVersion.create({ data: { dealId: deal.id, version, proposerRole, unitPrice, quantity, processingCost: economics.processingCost, qualityTerms: "Inspeksi fisik dan sampel wajib sebelum pengiriman", deliveryTerms: `${listing.originCity} ke ${requirement.destinationCity}; ongkir estimasi`, rationale, status: "ACCEPTED" } });
      await tx.economicSnapshot.create({ data: { dealId: deal.id, termsVersion: version, tariffVersion: tariff.tariffVersion, quantity, unitPrice, materialValue: economics.materialValue, logisticsCost: economics.logisticsCost, processingCost: economics.processingCost, buyerLandedCost: economics.buyerLandedCost, comparableAlternativeCost: economics.comparableAlternativeCost, buyerEstimatedSavings: economics.buyerEstimatedSavings, producerNetBenefit: economics.producerNetBenefit } });
      await tx.agreementDraft.create({ data: { dealId: deal.id, termsVersion: version, pdfBytes, pdfSha256, documentUri: `/api/deals/${deal.id}/contract?version=${version}`, checklistVerified: true, status: "READY_FOR_APPROVAL" } });
      if (trace) {
        await tx.dealRoom.update({ where: { id: deal.id }, data: { status: "PENDING_APPROVAL" } });
      }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return { version, economics } as const;
  } catch (error) {
    if (error instanceof Error && error.message === "STALE_TERMS") return { error: "Syarat telah berubah; muat ulang deal." } as const;
    if (error instanceof Prisma.PrismaClientKnownRequestError && (error.code === "P2034" || error.code === "P2002")) return { error: "Syarat berubah bersamaan; silakan ulangi." } as const;
    throw error;
  }
}
