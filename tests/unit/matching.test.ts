import assert from "node:assert/strict";
import test from "node:test";
import { scoreCandidate } from "../../src/lib/engine/matching";

const listing = { status: "ACTIVE", materialType: "Katun-Polyester", primaryFiberPct: 60, quantity: 500, condition: "GRADE_B_MINOR_DEFECT", contamination: "Belum diuji", initialOfferPrice: 5800 };
const requirement = { status: "ACTIVE", targetMaterial: "Katun-Polyester", acceptedAlternatives: ["Katun"], compositionMinPct: 50, compositionMaxPct: 70, acceptableCondition: "GRADE_B_MINOR_DEFECT", minQty: 300, maxQty: 800, deliveryRadiusKm: 120, processingCostPerKg: 350, comparableAlternativeUnitCost: 8000 };
const tariff = { distanceKm: 25, ratePerKg: 250, minCharge: 75000 };

test("server matching scores a valid synthetic route", () => {
  const result = scoreCandidate(listing, requirement, tariff);
  assert.equal(result.eligible, true);
  assert.equal(result.score, 93);
  assert.ok(result.gaps.includes("Kontaminasi belum diverifikasi"));
});

test("server matching rejects missing routes and composition mismatch", () => {
  const missingRoute = scoreCandidate(listing, requirement, null);
  assert.equal(missingRoute.eligible, false);
  assert.ok(missingRoute.reasons.includes("Tarif rute belum tersedia"));
  const mismatch = scoreCandidate({ ...listing, primaryFiberPct: 20 }, requirement, tariff);
  assert.equal(mismatch.eligible, false);
});

test("Grade A buyer does not receive lower grade material", () => {
  const result = scoreCandidate(listing, { ...requirement, acceptableCondition: "GRADE_A_NEW_OFFCUT" }, tariff);
  assert.equal(result.eligible, false);
  assert.ok(result.reasons.includes("Kualitas di bawah syarat Grade A Buyer"));
});

test("matching uses the requirement processing cost in the economic score", () => {
  const base = scoreCandidate(listing, requirement, tariff);
  const highProcessingCost = scoreCandidate(listing, { ...requirement, processingCostPerKg: 10_000 }, tariff);
  assert.equal(base.breakdown.economic, 20);
  assert.equal(highProcessingCost.breakdown.economic, 5);
});
