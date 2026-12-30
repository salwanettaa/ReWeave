import type { CostReview } from "@/generated/prisma/client";

export function costView(row: Omit<CostReview, "dealId">, termsVersion: number, role: "buyer" | "producer") {
  return {
    termsVersion, quantity: row.quantity, unitPrice: row.unitPrice,
    material: row.materialValue, logistics: row.logisticsCost,
    processing: row.processingCost, landed: row.buyerLandedCost,
    ...(role === "buyer"
      ? { alternative: row.comparableAlternativeCost, savings: row.buyerEstimatedSavings }
      : { producerNetBenefit: row.producerNetBenefit }),
  };
}
