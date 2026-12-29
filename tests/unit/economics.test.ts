import assert from "node:assert/strict";
import test from "node:test";
import { calculateEconomics } from "../../src/lib/engine/economics";

test("economic engine calculates landed cost and both parties' benefit", () => {
  const result = calculateEconomics({ quantityKg: 500, unitPrice: 5200, logisticsRatePerKg: 250, logisticsMinCharge: 75000, processingCostPerKg: 350, comparableAlternativeUnitCost: 8000, preparationCost: 80000, disposalCostSaved: 50000 });
  assert.equal(result.materialValue, 2600000);
  assert.equal(result.logisticsCost, 125000);
  assert.equal(result.processingCost, 175000);
  assert.equal(result.buyerLandedCost, 2900000);
  assert.equal(result.buyerEstimatedSavings, 1100000);
  assert.equal(result.producerNetBenefit, 2570000);
});

test("missing comparable price does not invent savings", () => {
  const result = calculateEconomics({ quantityKg: 100, unitPrice: 5000, logisticsRatePerKg: 100, logisticsMinCharge: 75000, processingCostPerKg: 0 });
  assert.equal(result.logisticsCost, 75000);
  assert.equal(result.buyerEstimatedSavings, null);
});

test("invalid economic inputs are rejected", () => {
  assert.throws(() => calculateEconomics({ quantityKg: -1, unitPrice: 5000, logisticsRatePerKg: 100, logisticsMinCharge: 0, processingCostPerKg: 0 }), RangeError);
});
