import assert from "node:assert/strict";
import test from "node:test";
import {
  appendTermsVersion,
  calculateDealEconomics,
  createDealCoreState,
  DealCoreError,
  projectEconomicSnapshot,
  recordDealApproval,
  type DealTerms,
} from "../../src/lib/engine/deal-core";

const terms: DealTerms = {
  unitPrice: 8_000,
  quantityKg: 100,
  processingCost: 100_000,
  qualityTerms: "Synthetic sample; inspection required",
  deliveryTerms: "Bandung delivery",
};

function pendingDeal() {
  return appendTermsVersion(createDealCoreState("buyer-1", "producer-1"), terms);
}

test("calculates deterministic landed cost, savings, and producer benefit", () => {
  const snapshot = calculateDealEconomics({
    quantityKg: 100,
    unitPrice: 8_000,
    logisticsRatePerKg: 200,
    logisticsMinimumCharge: 20_000,
    processingCost: 100_000,
    comparableAlternativeUnitCost: 10_000,
    producerPreparationCost: 50_000,
    producerDisposalCostSaved: 100_000,
  });

  assert.deepEqual(snapshot, {
    quantityKg: 100,
    unitPrice: 8_000,
    materialValue: 800_000,
    logisticsCost: 20_000,
    processingCost: 100_000,
    buyerLandedCost: 920_000,
    comparableAlternativeCost: 1_000_000,
    buyerEstimatedSavings: 80_000,
    producerNetBenefit: 850_000,
  });
});

test("leaves savings null when no comparable alternative exists", () => {
  const snapshot = calculateDealEconomics({
    quantityKg: 10,
    unitPrice: 1_000,
    logisticsRatePerKg: 100,
    logisticsMinimumCharge: 500,
    processingCost: 0,
    comparableAlternativeUnitCost: null,
    producerPreparationCost: 0,
    producerDisposalCostSaved: 0,
  });
  assert.equal(snapshot.buyerEstimatedSavings, null);
  assert.equal(snapshot.buyerLandedCost, 11_000);
});

test("rejects invalid economics inputs and unsafe currency totals", () => {
  assert.throws(
    () =>
      calculateDealEconomics({
        quantityKg: -1,
        unitPrice: 1,
        logisticsRatePerKg: 1,
        logisticsMinimumCharge: 0,
        processingCost: 0,
        comparableAlternativeUnitCost: null,
        producerPreparationCost: 0,
        producerDisposalCostSaved: 0,
      }),
    (error) => error instanceof DealCoreError && error.code === "INVALID_ECONOMIC_INPUT"
  );

  assert.throws(
    () =>
      calculateDealEconomics({
        quantityKg: Number.MAX_VALUE,
        unitPrice: Number.MAX_VALUE,
        logisticsRatePerKg: 0,
        logisticsMinimumCharge: 0,
        processingCost: 0,
        comparableAlternativeUnitCost: null,
        producerPreparationCost: 0,
        producerDisposalCostSaved: 0,
      }),
    (error) => error instanceof DealCoreError && error.code === "INVALID_ECONOMIC_INPUT"
  );
});

test("economic projections omit the other party's private metrics", () => {
  const snapshot = calculateDealEconomics({
    quantityKg: 10,
    unitPrice: 1_000,
    logisticsRatePerKg: 100,
    logisticsMinimumCharge: 500,
    processingCost: 0,
    comparableAlternativeUnitCost: 2_000,
    producerPreparationCost: 50,
    producerDisposalCostSaved: 100,
  });

  const buyerView = projectEconomicSnapshot(snapshot, "BUYER");
  const producerView = projectEconomicSnapshot(snapshot, "PRODUCER");
  assert.equal("producerNetBenefit" in buyerView, false);
  assert.equal("buyerEstimatedSavings" in producerView, false);
  assert.equal("comparableAlternativeCost" in producerView, false);
});

test("executes only after both companies approve the current terms", () => {
  const deal = pendingDeal();
  const buyerApproved = recordDealApproval(deal, {
    companyId: "buyer-1",
    termsVersion: 1,
    decision: "APPROVED",
  });
  assert.equal(buyerApproved.status, "PENDING_APPROVAL");

  const executed = recordDealApproval(buyerApproved, {
    companyId: "producer-1",
    termsVersion: 1,
    decision: "APPROVED",
  });
  assert.equal(executed.status, "EXECUTED");
});

test("a terms revision appends a version and invalidates prior approvals", () => {
  const firstVersion = recordDealApproval(pendingDeal(), {
    companyId: "buyer-1",
    termsVersion: 1,
    decision: "APPROVED",
  });
  const revised = appendTermsVersion(firstVersion, { ...terms, unitPrice: 7_500 });

  assert.equal(revised.currentTermsVersion, 2);
  assert.equal(revised.termsVersions.length, 2);
  assert.equal(revised.termsVersions[0].terms.unitPrice, 8_000);
  assert.equal(revised.approvals.at(-1)?.decision, "INVALIDATED");
  assert.equal(revised.status, "PENDING_APPROVAL");
  assert.throws(
    () => recordDealApproval(revised, { companyId: "producer-1", termsVersion: 1, decision: "APPROVED" }),
    (error) => error instanceof DealCoreError && error.code === "STALE_TERMS_VERSION"
  );
});

test("rejects invalid terms before they can be approved", () => {
  for (const invalidTerms of [
    { ...terms, unitPrice: -1 },
    { ...terms, quantityKg: 0 },
    { ...terms, processingCost: Number.NaN },
    { ...terms, qualityTerms: "   " },
    { ...terms, deliveryTerms: "" },
  ]) {
    assert.throws(
      () => appendTermsVersion(createDealCoreState("buyer-1", "producer-1"), invalidTerms),
      (error) => error instanceof DealCoreError && error.code === "INVALID_TERMS"
    );
  }
});

test("rejects an approval from an outsider, duplicate decision, or a rejected deal", () => {
  const deal = pendingDeal();
  assert.throws(
    () => recordDealApproval(deal, { companyId: "other", termsVersion: 1, decision: "APPROVED" }),
    (error) => error instanceof DealCoreError && error.code === "NOT_A_PARTICIPANT"
  );

  const buyerApproved = recordDealApproval(deal, {
    companyId: "buyer-1",
    termsVersion: 1,
    decision: "APPROVED",
  });
  assert.throws(
    () => recordDealApproval(buyerApproved, { companyId: "buyer-1", termsVersion: 1, decision: "APPROVED" }),
    (error) => error instanceof DealCoreError && error.code === "ALREADY_DECIDED"
  );

  const rejected = recordDealApproval(deal, {
    companyId: "producer-1",
    termsVersion: 1,
    decision: "REJECTED",
  });
  assert.equal(rejected.status, "FAILED");
  assert.throws(
    () => appendTermsVersion(rejected, terms),
    (error) => error instanceof DealCoreError && error.code === "TERMINAL_DEAL"
  );
});
