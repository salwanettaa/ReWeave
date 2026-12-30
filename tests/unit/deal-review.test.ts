import assert from "node:assert/strict";
import test from "node:test";
import { dealEvidence, visibleCost } from "../../src/lib/client/deal-review";
import type { Deal } from "../../src/lib/demo";

test("version zero is valid for review and private comparisons stay with their owner", () => {
  const cost = {
    termsVersion: 0,
    quantity: 500,
    unitPrice: 5500,
    material: 2750000,
    logistics: 900000,
    processing: 250000,
    landed: 3900000,
    alternative: 3600000,
    savings: -300000,
    producerNetBenefit: 2750000,
  };
  const buyer = visibleCost(cost, 0, "buyer");
  assert.equal(buyer?.savings, -300000);
  assert.equal(buyer?.producerNetBenefit, undefined);
  const producer = visibleCost(cost, 0, "producer");
  assert.equal(producer?.alternative, undefined);
  assert.equal(producer?.savings, undefined);
  assert.equal(producer?.producerNetBenefit, 2750000);
  assert.equal(visibleCost(cost, 1, "buyer"), undefined);
  assert.equal(
    visibleCost({ ...cost, termsVersion: undefined }, 0, "buyer"),
    undefined,
  );
  assert.equal(
    visibleCost({ ...cost, alternative: null, savings: null }, 0, "buyer")
      ?.savings,
    null,
  );
});

test("pending approval alone proves neither agent agreement nor a stored PDF", () => {
  const hash = "a".repeat(64);
  const draft = {
    termsVersion: 1,
    status: "READY_FOR_APPROVAL",
    pdfSha256: hash,
  };
  const deal: Deal = {
    id: "D",
    listingId: "L",
    requirementId: "R",
    termsVersion: 1,
    status: "PENDING_APPROVAL",
    approvedBuyer: false,
    approvedProducer: false,
    entries: [],
  };
  assert.equal(dealEvidence(deal).agreed, false);
  assert.equal(dealEvidence(deal).hash, undefined);
  deal.entries.push({
    agent: "Buyer Agent",
    text: "OK",
    tool: "accept_offer",
    status: "AGREED",
    termsVersion: 1,
  });
  deal.agreementDrafts = [draft];
  assert.equal(dealEvidence(deal).agreed, true);
  assert.equal(dealEvidence(deal).hash, hash);
  for (const invalid of [
    { ...draft, status: "VOID" },
    { ...draft, pdfSha256: null },
    { ...draft, pdfSha256: "abc" },
  ])
    assert.equal(
      dealEvidence({ ...deal, agreementDrafts: [invalid] }).hash,
      undefined,
    );
  deal.termsVersion++;
  assert.equal(dealEvidence(deal).agreed, false);
  assert.equal(dealEvidence(deal).hash, undefined);
});
