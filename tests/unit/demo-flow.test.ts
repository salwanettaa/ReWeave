import assert from "node:assert/strict";
import test from "node:test";
import { approveDeal, economics, initialState, matchListing, negotiate, reviseDeal, sampleListing } from "../../src/lib/demo";

test("listing must pass human review before matching", () => {
  const listing = sampleListing("A");
  const requirement = initialState.requirements[0];
  assert.equal(matchListing(listing, requirement).eligible, false);
  assert.equal(matchListing({ ...listing, status: "ACTIVE" }, requirement).eligible, true);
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
