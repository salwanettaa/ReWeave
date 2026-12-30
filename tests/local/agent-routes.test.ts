import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { POST as parse } from "../../src/app/api/demo-parse/route";
import { PATCH } from "../../src/app/api/listings/[id]/route";
import { POST as confirm } from "../../src/app/api/listings/[id]/confirm/route";
import { POST as discover } from "../../src/app/api/listings/[id]/discover/route";
import { POST as run } from "../../src/app/api/deals/[id]/agent-run/route";
import { POST as approve } from "../../src/app/api/deals/[id]/approvals/route";
import { POST as offer } from "../../src/app/api/deals/[id]/offers/route";
import { GET as detail } from "../../src/app/api/deals/[id]/route";
import { GET as workspace } from "../../src/app/api/workspace/route";
import { db } from "../../src/lib/server/db";

const producer = "producer-maju";
const buyer = "buyer-nusantara";
const request = (account = producer, body?: unknown) => new NextRequest("http://localhost/", {
  method: "POST", headers: { cookie: "reweave_demo_company=" + account },
  body: body instanceof FormData ? body : JSON.stringify(body),
});
const params = (id: string) => ({ params: Promise.resolve({ id }) });
const upload = (name: string, text: string, account = producer) => {
  const form = new FormData();
  form.append("file", new File([text], name));
  return parse(request(account, form));
};

// Run with node --import tsx --test tests/local/*.test.ts on a disposable seeded cluster.
test("AT-02 through negotiation, manual intervention, dual approval and party projections", async t => {
  assert.equal(process.env.DATABASE_URL, "postgresql://reweave_ci@127.0.0.1:55671/reweave_ci?schema=public");
  t.after(() => db.$disconnect());
  t.mock.method(globalThis, "fetch", async () => { throw Error("offline"); });
  const dbUrl = process.env.DATABASE_URL;
  try {
    delete process.env.DATABASE_URL;
    const unavailable = await upload("bad.csv", "");
    assert.equal(unavailable.status, 503);
    assert.equal((await unavailable.json()).listingId, undefined);
  } finally { process.env.DATABASE_URL = dbUrl; }
  assert.equal((await upload("draft.csv", "", buyer)).status, 403);
  for (const [name, data] of [["file.txt", ""], ["file.csv", "x".repeat(5242881)]]) {
    const invalid = await upload(name, data);
    assert.equal(invalid.status, 400);
    assert.equal((await invalid.json()).listingId, undefined);
  }
  assert.equal((await upload("ok.csv", "material,composition,quantity,condition,city,asking price\nKatun,Katun 60%,500,Grade B,Cimahi,5143")).status, 200);
  for (const [name, data] of [["empty.csv", ""], ["partial.csv", "material,quantity\nKatun,500"], ["bad.pdf", "invalid"]]) {
    const response = await upload(name, data);
    assert.equal(response.status, 422);
    const draft = await response.json();
    assert.ok(draft.listingId);
    const ctx = params(draft.listingId);
    assert.equal((await confirm(request(), ctx)).status, 409);
    assert.equal((await discover(request(), ctx)).status, 409);
    assert.equal((await PATCH(request(buyer, {}), ctx)).status, 403);
    assert.equal((await PATCH(request(producer, { quantity: 5 }), ctx)).status, 400);
    const correction = { title: "Kain Katun", materialType: "Katun", composition: "Katun 60%", quantity: 500,
      condition: "GRADE_B_MINOR_DEFECT", dimensionsForm: "Potongan", contamination: "Bersih",
      availabilityDate: "2099-01-01", originCity: "Cimahi", askingPricePrivate: 5143, initialOfferPrice: 5800 };
    assert.equal((await PATCH(request(producer, { ...correction, askingPricePrivate: 6000 }), ctx)).status, 400);
    assert.equal((await confirm(request(), ctx)).status, 409);
    assert.equal((await PATCH(request(producer, correction), ctx)).status, 200);
    const active = await confirm(request(), ctx);
    assert.equal(active.status, 200);
    assert.equal((await PATCH(request(producer, correction), ctx)).status, 409);
    const listing = (await active.json()).listing;
    const deal = await db.dealRoom.create({ data: { listingId: listing.id, producerCompanyId: listing.producerCompanyId,
      requirementId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", buyerCompanyId: "11111111-1111-4111-8111-111111111111",
      status: "MATCHED", maxRounds: data ? 3 : 1 } });
    const room = params(deal.id);
    assert.equal((await run(request("buyer-sofa"), room)).status, 404);
    const result = await (await run(request(buyer), room)).json();
    assert.equal((await run(request(), room)).status, 409);
    assert.doesNotMatch(JSON.stringify(result), /5143|6500/);
    if (!data) {
      assert.equal(result.status, "NEEDS_HUMAN");
      const state = (await (await workspace(request(buyer))).json()).state;
      assert.equal(state.deals.find((d: { id: string }) => d.id === deal.id).status, "NEEDS_HUMAN");
      const manual = await offer(request(producer, { termsVersion: 0, unitPrice: 5300, rationale: "Inspeksi" }), room);
      assert.equal(manual.status, 200);
    } else {
      assert.equal(result.status, "PENDING_APPROVAL");
      assert.equal(result.termsVersion, 1);
    }
    await db.toolExecutionLog.create({ data: {
      dealId: deal.id, agentRole: "SYSTEM", llmProvider: "deterministic-demo", toolName: "calculate_buyer_total_cost",
      sanitizedInput: { maxPricePrivate: 6500 }, sanitizedOutput: { buyerEstimatedSavings: 5143 }, success: true, durationMs: 1,
    } });
    for (const account of [producer, buyer]) {
      const view = (await (await detail(request(account), room)).json()).deal;
      assert.doesNotMatch(JSON.stringify(view.toolLogs), /Private|5143|6500|buyerEstimatedSavings|producerNetBenefit/);
      assert.doesNotMatch(JSON.stringify(account === buyer ? view.listing : view.requirement), /Private|5143|6500/);
      assert.equal(view.status, "PENDING_APPROVAL");
      const approval = await approve(request(account, { decision: "APPROVED", termsVersion: 1, acknowledged: true }), room);
      assert.equal(approval.status, 200);
    }
    assert.equal((await db.dealRoom.findUniqueOrThrow({ where: { id: deal.id } })).status, "EXECUTED");
  }
});
