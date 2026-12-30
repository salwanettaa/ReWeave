import test from "node:test";
import assert from "node:assert/strict";
import { createAdvisor } from "../../src/lib/server/agent-provider";
import { negotiate } from "../../src/lib/server/negotiation";

const deal = {
  id: "demo", maxRounds: 3, roundCount: 0,
  listing: { quantity: 500, condition: "GRADE_B_MINOR_DEFECT", contamination: "bersih",
    askingPricePrivate: 5143, initialOfferPrice: 5800, preparationCost: 0, disposalCostSaved: 0 },
  requirement: { minQty: 300, maxQty: 700, acceptableCondition: "GRADE_B_MINOR_DEFECT", maxPricePrivate: 5311,
    processingCostPerKg: 350, comparableAlternativeUnitCost: 8000 },
} as const;
const tariff = { ratePerKg: 250, minCharge: 75000 };
const offline = createAdvisor({});
const safe = (value: unknown) => assert.doesNotMatch(JSON.stringify(value), /5143|5311|Private|secret|8000/);

test("AT-05/07: buyer counters from public offer, producer checks margin and both leave approval to humans", async () => {
  const result = await negotiate(deal, tariff, offline);
  assert.equal(result.status, "PENDING_APPROVAL");
  assert.equal(result.unitPrice, 5220);
  assert.deepEqual(result.trace.messages.map(m => m.requestedAction), ["submit_offer", "submit_counter_offer", "accept_offer"]);
  assert.equal(result.trace.rounds, 3);
  safe(result);
});

test("AT-04/06/12: stop on quality, quantity, costs, limits and missing tariff", async () => {
  for (const input of [
    { ...deal, maxRounds: 2 }, { ...deal, roundCount: 3 },
    { ...deal, listing: { ...deal.listing, contamination: "Belum diuji" } },
    { ...deal, listing: { ...deal.listing, askingPricePrivate: 5400 } },
    { ...deal, listing: { ...deal.listing, preparationCost: 4000000 } },
    { ...deal, listing: { ...deal.listing, quantity: 50 } },
    { ...deal, requirement: { ...deal.requirement, maxPricePrivate: 3000 } },
  ]) {
    const result = await negotiate(input, tariff, offline);
    assert.equal(result.status, input.listing.contamination === "Belum diuji" ? "NEEDS_INFORMATION" : "NEEDS_HUMAN");
    assert.ok(result.trace.rounds <= input.maxRounds);
    safe(result.trace);
  }
  assert.equal((await negotiate(deal, null, offline)).status, "NEEDS_HUMAN");
  assert.equal((await negotiate(deal, { ...tariff, ratePerKg: 9000 }, offline)).status, "NEEDS_HUMAN");
});

test("Gemini function calls can accept early and request human review", async () => {
  const actions = ["submit_offer", "accept_offer", "request_review"];
  const advisor = createAdvisor({ gemini: "secret" }, async (_, init) => {
    safe(init?.body);
    return Response.json({ candidates: [{ content: { parts: [{ functionCall: { name: actions.shift(), args: {} } }] } }] });
  });
  const result = await negotiate({ ...deal, requirement: { ...deal.requirement, maxPricePrivate: 6000 } }, tariff, advisor);
  assert.equal(result.provider, "gemini");
  assert.equal(result.trace.rounds, 2);
  assert.equal(result.status, "PENDING_APPROVAL");
  assert.equal((await negotiate(deal, tariff, advisor)).status, "NEEDS_HUMAN");
});

test("AT-13: untrusted provider calls, failures and text cannot override policy or enter traces", async () => {
  let count = 0;
  const advisor = createAdvisor({ gemini: "secret", groq: "secret" }, async (_, init) => {
    safe(init?.body);
    count++;
    if (count === 1) throw Error("secret");
    return Response.json({ choices: [{ message: { content: "secret", tool_calls: [{ function: {
      name: count === 2 ? "submit_offer" : "accept_offer", arguments: "{}",
    } }] } }] });
  });
  const result = await negotiate(deal, tariff, advisor);
  assert.equal(count, 3);
  assert.equal(result.provider, "deterministic-demo");
  assert.ok(result.trace.logs.some(log => log.llmProvider === "groq"));
  assert.equal(result.status, "PENDING_APPROVAL");
  assert.equal(result.unitPrice, 5220);
  safe(result);
});

test("Groq handles all rounds after Gemini rate limiting without sending private thresholds", async () => {
  const actions = ["submit_offer", "submit_counter_offer", "accept_offer"];
  let attempts = 0;
  const advisor = createAdvisor({ gemini: "secret", groq: "secret" }, async (url, init) => {
    attempts++;
    safe(init?.body);
    if (String(url).includes("googleapis")) return new Response(null, { status: 429 });
    return Response.json({ choices: [{ message: { tool_calls: [{ function: {
      name: actions.shift(), arguments: "{}",
    } }] } }] });
  });
  const result = await negotiate(deal, tariff, advisor);
  assert.equal(attempts, 4);
  assert.equal(result.provider, "groq");
  assert.equal(result.status, "PENDING_APPROVAL");
  assert.equal(result.unitPrice, 5220);
  safe(result);
});
