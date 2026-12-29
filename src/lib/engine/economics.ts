export type EconomicInputs = {
  quantityKg: number;
  unitPrice: number;
  logisticsRatePerKg: number;
  logisticsMinCharge: number;
  processingCostPerKg: number;
  comparableAlternativeUnitCost?: number | null;
  preparationCost?: number;
  disposalCostSaved?: number;
};

export function calculateEconomics(input: EconomicInputs) {
  const moneyFields = [input.unitPrice, input.logisticsRatePerKg, input.logisticsMinCharge, input.processingCostPerKg, input.preparationCost ?? 0, input.disposalCostSaved ?? 0];
  if (!Number.isFinite(input.quantityKg) || input.quantityKg <= 0 || moneyFields.some((value) => !Number.isFinite(value) || value < 0)) throw new RangeError("Economic inputs must be finite and non-negative.");
  if (input.comparableAlternativeUnitCost != null && (!Number.isFinite(input.comparableAlternativeUnitCost) || input.comparableAlternativeUnitCost < 0)) throw new RangeError("Alternative price must be finite and non-negative.");
  const materialValue = Math.round(input.quantityKg * input.unitPrice);
  const logisticsCost = Math.round(Math.max(input.logisticsMinCharge, input.quantityKg * input.logisticsRatePerKg));
  const processingCost = Math.round(input.quantityKg * input.processingCostPerKg);
  const buyerLandedCost = materialValue + logisticsCost + processingCost;
  const comparableAlternativeCost = input.comparableAlternativeUnitCost == null ? null : Math.round(input.quantityKg * input.comparableAlternativeUnitCost);
  const buyerEstimatedSavings = comparableAlternativeCost == null ? null : comparableAlternativeCost - buyerLandedCost;
  const producerNetBenefit = materialValue + (input.disposalCostSaved ?? 0) - (input.preparationCost ?? 0);
  return { quantityKg: input.quantityKg, unitPrice: input.unitPrice, materialValue, logisticsCost, processingCost, buyerLandedCost, comparableAlternativeCost, buyerEstimatedSavings, producerNetBenefit };
}
