// Local production build, Chrome and Playwright Core. All API responses are synthetic.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const browser = await chromium.launch({ channel: "chrome" });
const origin = "http://127.0.0.1:" + Number(process.argv[2] || 3559);
const pdf = Buffer.from("%PDF-1.7\nsynthetic fixture");
const hash = createHash("sha256").update(pdf).digest("hex");
const baseline = {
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
const deal = {
  id: "D",
  listingId: "L",
  requirementId: "R",
  status: "NEEDS_HUMAN",
  termsVersion: 0,
  entries: [],
  reason: "Periksa tawaran",
  economic: baseline,
};
let city = "Semarang";
let buyerId = "buyer-kreasi";
const errors = [];
let releaseReview;
const lateResponse = new Promise((resolve) => {
  releaseReview = resolve;
});
async function open(producer) {
  const page = await browser.newPage();
  page.setDefaultTimeout(14000);
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === "/api/workspace")
      return route.fulfill({
        json: {
          state: {
            companyId: producer ? "producer-maju" : buyerId,
            listings: [
              {
                id: "L",
                title: "Katun-Polyester",
                city: "Cimahi",
                quantity: 500,
                askingPrice: 5500,
              },
            ],
            requirements: [{ id: "R", companyId: buyerId, city }],
            deals: [deal],
          },
        },
      });
    if (path.endsWith("/offers")) {
      const { unitPrice, termsVersion } = request.postDataJSON();
      assert.equal(termsVersion, 0);
      if (producer) await lateResponse;
      if (unitPrice === 7400)
        return route.fulfill({
          status: 409,
          json: {
            error: "Terlalu mahal",
            costReview: {
              ...baseline,
              unitPrice,
              material: 3700000,
              landed: 4850000,
              savings: -1250000,
            },
          },
        });
      assert.equal(unitPrice, 6000);
      Object.assign(deal, {
        status: "PENDING_APPROVAL",
        termsVersion: 1,
        agreedPrice: unitPrice,
        economic: {
          ...baseline,
          termsVersion: 1,
          unitPrice,
          material: 3000000,
          logistics: 125000,
          processing: 175000,
          landed: 3300000,
          alternative: 4000000,
          savings: 700000,
        },
        agreementDrafts: [
          { termsVersion: 1, status: "READY_FOR_APPROVAL", pdfSha256: hash },
        ],
      });
      return route.fulfill({ json: { version: 1 } });
    }
    if (path.endsWith("/contract"))
      return route.fulfill({ contentType: "application/pdf", body: pdf });
    return route.fulfill({ status: 404, json: {} });
  });
  await page.context().addCookies([
    { name: "reweave_demo_company", value: producer ? "producer-maju" : buyerId, url: origin, httpOnly: true },
  ]);
  await page.goto(origin + "/deals/D");
  return page;
}
const input = (page) => page.getByLabel("Tawaran manual");
const send = (page) =>
  page.getByRole("button", { name: "Kirim tawaran manual" }).click();
try {
  const buyer = await open(false);
  for (const value of ["Rp3.900.000", "Rp3.600.000", "Rp300.000"])
    await buyer.getByText(value, { exact: true }).waitFor();
  assert.equal(await buyer.getByText("Manfaat bersih Producer").count(), 0);
  await input(buyer).fill("7400");
  await send(buyer);
  await buyer.getByText("Rp4.850.000").waitFor();
  await input(buyer).fill("6000");
  assert.equal(await buyer.getByText("Rp4.850.000").count(), 0);
  await buyer.close();
  console.log("Semarang v0 and private 409 passed");
  city = "Bandung";
  buyerId = "buyer-nusantara";
  delete deal.economic;
  const producer = await open(true);
  await input(producer).fill("6100");
  await producer.waitForResponse((r) => r.url().endsWith("/api/workspace"));
  assert.equal(await input(producer).inputValue(), "6100");
  await input(producer).fill("7400");
  await Promise.all([
    producer.waitForRequest((r) => r.url().endsWith("/offers")),
    send(producer),
  ]);
  const other = await open(false);
  await input(other).fill("6000");
  await send(other);
  await producer.getByText("Menunggu approval", { exact: true }).waitFor();
  const received = producer.waitForResponse((r) => r.url().endsWith("/offers"));
  releaseReview();
  await received;
  assert.equal(await input(producer).count(), 0);
  assert.equal(await producer.getByText("Periksa tawaran").count(), 0);
  assert.equal(await producer.getByText("Supplier pembanding").count(), 0);
  assert.equal(await producer.getByText(/AGREED/).count(), 0);
  await producer.getByText(hash, { exact: false }).waitFor();
  await Promise.all([
    producer.waitForEvent("download"),
    producer.getByText("Unduh draft").click(),
  ]);
  assert.equal(await producer.getByText("Rp4.850.000").count(), 0);
  assert.equal(await producer.getByText("Terlalu mahal").count(), 0);
  await producer.getByLabel("Saya memahami").check();
  Object.assign(deal, {
    termsVersion: 2,
    entries: [
      {
        tool: "accept_offer",
        status: "AGREED",
        termsVersion: 2,
        agent: "Buyer Agent",
        text: "OK",
      },
    ],
  });
  await producer.evaluate(() => window.dispatchEvent(new Event("focus")));
  await producer.getByText(/AGREED/).waitFor();
  assert.equal(await producer.getByLabel("Saya memahami").isChecked(), false);
  assert.equal(await producer.getByText(hash, { exact: false }).count(), 0);
  assert.equal(await producer.getByText("Total landed cost").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Bandung two contexts, automatic refresh, draft hash and agreement version passed",
  );
} finally {
  await browser.close();
}
