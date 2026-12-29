import assert from "node:assert/strict";
import test from "node:test";
import { approveDeal, cottonPercentage, economics, initialState, matchListing, negotiate, reviseDeal, sampleListing } from "../../src/lib/demo";

test("listing must pass human review before matching", () => {
  const listing = sampleListing("A");
  const requirement = initialState.requirements[0];
  assert.equal(matchListing(listing, requirement).eligible, false);
  assert.equal(matchListing({ ...listing, status: "ACTIVE" }, requirement).eligible, true);
});

test("paused buyer requirements stop new matching until reactivated", () => {
  const listing = { ...sampleListing("A"), status: "ACTIVE" as const };
  const requirement = initialState.requirements[0];
  assert.equal(matchListing(listing, { ...requirement, status: "PAUSED" }).eligible, false);
  assert.equal(matchListing(listing, requirement).eligible, true);
});

test("composition and accepted alternatives apply to hard filters", () => {
  const listing = { ...sampleListing("A"), status: "ACTIVE" as const };
  const requirement = initialState.requirements[0];
  assert.equal(cottonPercentage("60% Cotton / 40% Polyester"), 60);
  assert.equal(matchListing({ ...listing, material: "Katun" }, requirement).eligible, true);
  const mismatch = matchListing({ ...listing, composition: "Katun 20% / Polyester 80%" }, requirement);
  assert.equal(mismatch.eligible, false);
  assert.match(mismatch.reasons.join(" "), /Komposisi katun/);
  const unknown = matchListing({ ...listing, composition: "Tidak diketahui" }, requirement);
  assert.equal(unknown.eligible, true);
  assert.ok(unknown.gaps.includes("Komposisi katun belum terukur"));
});

test("successful terms count only after both approvals on the current version", () => {
  const listing = { ...sampleListing("A"), status: "ACTIVE" as const };
  const requirement = initialState.requirements[0];
  let deal = negotiate(listing, requirement, "DEAL-TEST");
  assert.equal(deal.status, "PENDING_APPROVAL");
  const cost = economics(listing, requirement, deal.agreedPrice!);
  assert.equal(cost.landed, cost.material + cost.logistics + cost.processing);
  assert.ok(cost.savings > 0);
  deal = approveDeal(deal, "producer");
  assert.equal(deal.status, "PENDING_APPROVAL");
  deal = reviseDeal(deal, deal.agreedPrice! - 100);
  assert.equal(deal.approvedProducer, false);
  assert.equal(deal.termsVersion, 2);
  deal = approveDeal(deal, "buyer");
  assert.equal(deal.status, "PENDING_APPROVAL");
  deal = approveDeal(deal, "producer");
  assert.equal(deal.status, "EXECUTED");
});

test("poor material quality stops negotiation", () => {
  const listing = { ...sampleListing("B"), status: "ACTIVE" as const };
  const deal = negotiate(listing, initialState.requirements[0], "DEAL-FAILED");
  assert.equal(deal.status, "FAILED");
  assert.equal(deal.agreedPrice, undefined);
});
