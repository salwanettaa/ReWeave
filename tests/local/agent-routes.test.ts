import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { POST as createDeal } from "../../src/app/api/deals/route";
import { GET as contract } from "../../src/app/api/deals/[id]/contract/route";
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
import { GET as analytics } from "../../src/app/api/analytics/route";
import { GET as listDeals } from "../../src/app/api/deals/route";
import { GET as context, POST as switchAccount } from "../../src/app/api/demo-context/route";
import { demoAccounts, demoCookie, type DemoAccountId } from "../../src/lib/server/demo-context";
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
test("analytics and workspace follow the same demo cookie across account switches", async t => {
  assert.equal(process.env.DATABASE_URL, "postgresql://reweave_ci@127.0.0.1:55671/reweave_ci?schema=public");
  const producerCompanyId = demoAccounts[producer].companyId;
  const listing = await db.wasteListing.create({ data: {
    producerCompanyId, status: "ACTIVE", title: "Analytics", materialType: "Katun", composition: "Katun 60%",
    quantity: 500, condition: "GRADE_B_MINOR_DEFECT", dimensionsForm: "Potongan", contamination: "Bersih",
    availabilityDate: new Date("2099-01-01"), originCity: "Cimahi", askingPricePrivate: 5143, initialOfferPrice: 5800,
  } });
  const listingId = listing.id;
  t.after(async () => {
    await db.dealRoom.deleteMany({ where: { listingId } });
    await db.wasteListing.delete({ where: { id: listingId } });
    await db.$disconnect();
  });
  async function fixture(id: DemoAccountId, quantity: number, status: "EXECUTED" | "MATCHED") {
    const buyerCompanyId = demoAccounts[id].companyId;
    const requirement = await db.materialRequirement.findFirstOrThrow({ where: { buyerCompanyId } });
    const deal = await db.dealRoom.create({ data: {
      listingId, producerCompanyId, buyerCompanyId, requirementId: requirement.id, status, currentTermsVersion: 2,
      offerVersions: { create: [1, 2].map(version => ({
        version, proposerRole: "BUYER_AGENT" as const, unitPrice: 10, quantity, processingCost: 0,
        qualityTerms: "A", deliveryTerms: "local", rationale: "test",
      })) },
    } });
    await db.economicSnapshot.createMany({ data: [1, 2].map(termsVersion => ({
      dealId: deal.id, termsVersion, tariffVersion: "test", quantity: termsVersion === 2 ? quantity : 999,
      unitPrice: 10, materialValue: quantity * 10, logisticsCost: 0, processingCost: 0,
      buyerLandedCost: quantity * 10, buyerEstimatedSavings: quantity * 2, producerNetBenefit: quantity * 3,
    })) });
    return deal.id;
  }
  const first = await fixture(buyer, 40, "EXECUTED");
  const second = await fixture("buyer-sofa", 60, "EXECUTED");
  const pending = await fixture(buyer, 90, "MATCHED");
  let cookie = "";
  async function verify(id: DemoAccountId, ids: string[], kg: number) {
    const get = (path: string) => new NextRequest("http://localhost/api/" + path + "?companyId=producer-maju", {
      headers: { cookie },
    });
    const identity = context(get("demo-context"));
    assert.deepEqual(await identity.json(), { id, ...demoAccounts[id] });
    assert.equal(identity.headers.has("set-cookie"), false);
    const stateResponse = await workspace(get("workspace"));
    const list = await listDeals(get("deals"));
    const room = await detail(get("deals/" + first), params(first));
    const totals = await analytics(get("analytics"));
    for (const response of [identity, stateResponse, list, room, totals]) {
      assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    }
    assert.equal(room.status, ids.includes(first) ? 200 : 404);
    const { state } = await stateResponse.json();
    assert.equal(state.companyId, id);
    for (const rows of [state.deals, (await list.json()).deals]) {
      assert.deepEqual(rows.map((row: { id: string }) => row.id).sort(), [...ids].sort());
    }
    const executed = state.deals.filter((row: { status: string }) => row.status === "EXECUTED");
    assert.equal(executed.length, ids.filter(key => key !== pending).length);
    assert.equal(executed.reduce((sum: number, row: { economic: { quantity: number } }) => sum + row.economic.quantity, 0), kg);
    assert.deepEqual(await totals.json(), { metrics: {
      executedDeals: executed.length, materialDivertedKg: kg,
      ...(id === producer ? { producerNetBenefit: kg * 3 } : { buyerEstimatedSavings: kg * 2 }),
    } });
  }
  await verify(buyer, [first, pending], 40);
  for (const [id, ids, kg] of [
    [producer, [first, second, pending], 100], ["buyer-kreasi", [], 0],
    ["buyer-sofa", [second], 60], [buyer, [first, pending], 40],
  ] as const) {
    const result = await switchAccount(request(buyer, { companyId: id }));
    assert.equal(result.status, 200);
    assert.deepEqual(await result.json(), { id, ...demoAccounts[id] });
    cookie = result.headers.get("set-cookie")!.split(";")[0];
    assert.equal(cookie, demoCookie + "=" + id);
    await verify(id, [...ids], kg);
  }
  const invalid = await switchAccount(request(buyer, { companyId: "invalid" }));
  assert.equal(invalid.status, 400);
  assert.equal(invalid.headers.has("set-cookie"), false);
  cookie = demoCookie + "=invalid";
  await verify(buyer, [first, pending], 40);
});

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
      assert.equal(result.reason, "Batas putaran negosiasi tercapai.");
      for (const id of [buyer, buyer, producer, producer]) {
        const reload = await workspace(new NextRequest("http://localhost/api/workspace", {
          headers: { cookie: demoCookie + "=" + id },
        }));
        assert.equal(reload.status, 200);
        const { state } = await reload.json();
        const saved = state.deals.find((d: { id: string }) => d.id === deal.id);
        assert.equal(saved.status, "NEEDS_HUMAN");
        assert.equal(saved.reason, result.reason);
      }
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

test("AT-08/09/10: concurrent approvals serialize per deal and version", async t => {
  assert.equal(process.env.DATABASE_URL, "postgresql://reweave_ci@127.0.0.1:55671/reweave_ci?schema=public");
  const producerCompanyId = "44444444-4444-4444-8444-444444444444";
  const buyerCompanyId = "11111111-1111-4111-8111-111111111111";
  const listing = await db.wasteListing.create({ data: {
    producerCompanyId, status: "ACTIVE", title: "Concurrent approvals", materialType: "Katun", composition: "Katun 60%",
    quantity: 500, condition: "GRADE_B_MINOR_DEFECT", dimensionsForm: "Potongan", contamination: "Bersih",
    availabilityDate: new Date("2099-01-01"), originCity: "Cimahi", askingPricePrivate: 5143, initialOfferPrice: 5800,
  } });
  t.after(async () => {
    await db.dealRoom.deleteMany({ where: { listingId: listing.id } });
    await db.wasteListing.delete({ where: { id: listing.id } });
  });
  t.after(() => db.$disconnect());
  const metrics = async () => (await (await analytics(request(buyer))).json()).metrics;
  const before = await metrics();
  const results = new Map<string, number>();
  for (let i = 0; i < 30; i++) {
    const { id } = await db.dealRoom.create({ data: {
      producerCompanyId, buyerCompanyId, listingId: listing.id, status: "MATCHED",
      requirementId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    } });
    const room = params(id);
    const revise = (termsVersion: number) => offer(request(producer, {
      termsVersion, unitPrice: 5300, rationale: "Inspeksi",
    }), room);
    assert.equal((await revise(0)).status, 200);
    const sign = (account: string, termsVersion = 1) =>
      approve(request(account, { decision: "APPROVED", termsVersion, acknowledged: true }), room);
    if (i === 0) {
      const duplicates = await Promise.all([sign(producer), sign(producer)]);
      assert.deepEqual(duplicates.map(r => r.status).sort(), [200, 409]);
      assert.match((await duplicates.find(r => r.status === 409)!.json()).error, /sudah memutuskan/);
      assert.equal(await db.approval.count({ where: { dealId: id } }), 1);
      assert.deepEqual(await metrics(), before);
      const revised = await revise(1);
      assert.equal(revised.status, 200);
      assert.equal((await revised.json()).version, 2);
      const old = new NextRequest("http://localhost/?version=1", { headers: { cookie: demoCookie + "=" + buyer } });
      assert.equal((await contract(old, room)).status, 404);
      const { deal } = await (await detail(request(buyer), room)).json();
      assert.equal(deal.currentTermsVersion, 2);
      assert.equal(deal.agreementDrafts[1].termsVersion, 2);
      const pdf = await contract(request(buyer), room);
      assert.equal(createHash("sha256").update(new Uint8Array(await pdf.arrayBuffer())).digest("hex"),
        deal.agreementDrafts[1].pdfSha256);
      const stale = await sign(buyer);
      assert.equal(stale.status, 409);
      assert.match((await stale.json()).error, /Versi syarat/);
      assert.equal((await db.approval.findFirstOrThrow({ where: { dealId: id } })).decision, "INVALIDATED");
      assert.equal((await db.agreementDraft.findFirstOrThrow({ where: { dealId: id, termsVersion: 1 } })).status, "VOID");
      assert.deepEqual(await metrics(), before);
    }
    const version = i === 0 ? 2 : 1;
    const parties = i % 2 ? [buyer, producer] : [producer, buyer];
    const responses = await Promise.all(parties.map(account => sign(account, version)));
    const state = await db.dealRoom.findUniqueOrThrow({ where: { id }, include: {
      approvals: { where: { termsVersion: version } }, agreementDrafts: { where: { termsVersion: version } },
      economicSnapshots: true, offerVersions: true,
    } });
    for (const response of responses) assert.match(response.headers.get("content-type") ?? "", /application\/json/);
    const codes = await Promise.all(responses.map(async response => {
      const body = await response.json();
      return response.status + " " + (body.status ?? body.error);
    }));
    const key = [codes.sort().join(" + "), state.status, state.agreementDrafts[0].status, state.approvals.length].join(" / ");
    results.set(key, (results.get(key) ?? 0) + 1);
    assert.equal(state.currentTermsVersion, version);
    assert.equal(state.economicSnapshots.length, version);
    assert.equal(state.offerVersions.length, version);
    assert.deepEqual(state.approvals.filter(a => a.decision === "APPROVED").map(a => a.companyId).sort(),
      [buyerCompanyId, producerCompanyId]);
    assert.equal((await sign(buyer, version)).status, 409);
    assert.equal(await db.approval.count({ where: { dealId: id } }), version + 1);
  }
  t.diagnostic(JSON.stringify(Object.fromEntries(results)));
  const after = await metrics();
  assert.equal(after.executedDeals - before.executedDeals, 30);
  assert.equal(after.materialDivertedKg - before.materialDivertedKg, 30 * 500);
  assert.equal(after.buyerEstimatedSavings - before.buyerEstimatedSavings, 30 * 500 * (8000 - 5300 - 250 - 350));
  assert.equal(results.get("200 EXECUTED + 200 PENDING_APPROVAL / EXECUTED / EXECUTED / 2"), 30);
});

test("AT-04/06/07: inspection, private reviews and durable versioned evidence", async t => {
  assert.equal(process.env.DATABASE_URL, "postgresql://reweave_ci@127.0.0.1:55671/reweave_ci?schema=public");
  t.after(() => db.$disconnect());
  t.mock.method(globalThis, "fetch", async () => { throw Error("offline"); });
  const outsider = "buyer-sofa";
  const sha = (data: Uint8Array) => createHash("sha256").update(data).digest("hex");
  const reload = async (id: string, account: string) => {
    const { state } = await (await workspace(request(account))).json();
    return state.deals.find((row: { id: string }) => row.id === id);
  };
  async function open(condition: "NEEDS_SORTING" | "GRADE_B_MINOR_DEFECT", destination = buyer) {
    const listing = await db.wasteListing.create({ data: {
      producerCompanyId: demoAccounts[producer].companyId, status: "NEEDS_REVIEW", title: "Test evidence",
      materialType: "Katun-Polyester", composition: "Katun 60%", primaryFiberPct: 60, quantity: 500,
      condition, dimensionsForm: "Potongan", contamination: "Bersih", originCity: "Cimahi",
      askingPricePrivate: 5143, initialOfferPrice: destination === buyer ? 6000 : 7000,
      availabilityDate: new Date("2099-01-01"),
    } });
    assert.equal((await confirm(request(), params(listing.id))).status, 200);
    assert.equal((await discover(request(), params(listing.id))).status, 200);
    const rejected = await db.matchCandidate.findFirstOrThrow({ where: {
      listingId: listing.id, requirementId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    } });
    assert.equal(rejected.hardFilterPassed, false);
    assert.match(JSON.stringify(rejected.filterReasons), /Grade A/);
    const response = await createDeal(request(producer, { listingId: listing.id, requirementId:
      destination === buyer ? "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" : "cccccccc-cccc-4ccc-8ccc-cccccccccccc" }));
    assert.equal(response.status, 201);
    const { deal } = await response.json();
    assert.equal(deal.status, "MATCHED");
    const result = await (await run(request(destination), params(deal.id))).json();
    return { id: deal.id as string, result };
  }

  const inspection = await open("NEEDS_SORTING");
  assert.equal(inspection.result.status, "NEEDS_INFORMATION");
  assert.match(inspection.result.reason, /inspeksi/);
  const saved = await db.dealRoom.findUniqueOrThrow({ where: { id: inspection.id } });
  assert.equal(saved.status, "NEEDS_INFORMATION");
  assert.equal(saved.closeReason, inspection.result.reason);
  assert.equal(saved.currentTermsVersion, 0);
  for (const account of [producer, buyer]) {
    const room = await reload(inspection.id, account);
    assert.equal(room.status, saved.status);
    assert.equal(room.reason, saved.closeReason);
    assert.equal(room.entries[0].agent, "Buyer Agent");
    assert.equal(room.entries[0].tool, "request_inspection");
    assert.deepEqual(room.agreementDrafts, []);
    assert.equal(room.economic, undefined);
  }

  const loss = await open("GRADE_B_MINOR_DEFECT", "buyer-kreasi");
  assert.equal(loss.result.status, "NEEDS_HUMAN");
  const attempt = (account: string, termsVersion = 0) => offer(request(account,
    { termsVersion, unitPrice: 5300, rationale: "Review" }), params(loss.id));
  for (const account of [producer, "buyer-kreasi"]) {
    const failed = await attempt(account);
    assert.equal(failed.status, 409);
    const { costReview } = await failed.json();
    assert.deepEqual(costReview, {
      termsVersion: 0, quantity: 500, unitPrice: 5300, material: 2650000, logistics: 900000,
      processing: 250000, landed: 3800000,
      ...(account === producer ? { producerNetBenefit: 2650000 } : { alternative: 3600000, savings: -200000 }),
    });
    const room = await reload(loss.id, account);
    const { deal } = await (await detail(request(account), params(loss.id))).json();
    assert.deepEqual(deal.costReview, room.economic);
    assert.equal(room.economic.unitPrice, 7000);
    assert.equal(room.economic.landed, 4650000);
    assert.equal(room.economic.savings, account === producer ? undefined : -1050000);
    assert.equal(room.economic.producerNetBenefit, account === producer ? 3500000 : undefined);
    assert.equal(deal.currentTermsVersion, 0);
    assert.deepEqual(deal.economicSnapshots, []);
    assert.deepEqual(deal.offerVersions, []);
  }
  for (const [response, code] of [[await attempt(outsider), 404], [await attempt(producer, 1), 409]] as const) {
    assert.equal(response.status, code);
    assert.deepEqual(Object.keys(await response.json()), ["error"]);
  }

  const { id, result } = await open("GRADE_B_MINOR_DEFECT");
  assert.equal(result.status, "PENDING_APPROVAL");
  assert.equal(result.termsVersion, 1);
  const ctx = params(id);
  const stored = await db.agreementDraft.findFirstOrThrow({ where: { dealId: id, termsVersion: 1 } });
  assert.ok(stored.pdfBytes);
  assert.equal(Buffer.from(stored.pdfBytes).subarray(0, 5).toString(), "%PDF-");
  assert.equal(sha(stored.pdfBytes), stored.pdfSha256);
  t.diagnostic(JSON.stringify({ id, sha256: stored.pdfSha256 }));
  await db.$disconnect();
  assert.equal((await contract(request(outsider), ctx)).status, 404);
  assert.equal((await detail(request(outsider), ctx)).status, 404);
  assert.equal(await reload(id, outsider), undefined);
  for (const account of [buyer, producer]) {
    const room = await reload(id, account);
    assert.equal(room.status, "PENDING_APPROVAL");
    assert.equal(room.entries.at(-1).status, "AGREED");
    assert.equal(room.entries.at(-1).termsVersion, 1);
    assert.equal(room.entries.at(-1).price, 5400);
    assert.equal(room.economic.termsVersion, 1);
    assert.equal(room.economic.landed, 3000000);
    assert.equal(room.agreementDrafts[0].pdfSha256, stored.pdfSha256);
    const { deal } = await (await detail(request(account), ctx)).json();
    assert.equal(deal.economicSnapshots[0].termsVersion, 1);
    assert.equal(deal.agreementDrafts[0].termsVersion, 1);
    assert.doesNotMatch(JSON.stringify([room, deal]), /pdfBytes/);
    assert.doesNotMatch(JSON.stringify([room, deal]), account === buyer
      ? /askingPricePrivate|producerNetBenefit/ : /maxPricePrivate|buyerEstimatedSavings|comparableAlternativeCost/);
    const pdf = await contract(request(account), ctx);
    assert.match(pdf.headers.get("cache-control") ?? "", /no-store/);
    assert.equal(sha(new Uint8Array(await pdf.arrayBuffer())), stored.pdfSha256);
  }
});
