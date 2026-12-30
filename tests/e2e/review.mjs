// Run against a local app with Playwright Core installed and Chrome available.
import assert from "node:assert/strict";
import PDFDocument from "pdfkit";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const origin = "http://127.0.0.1:" + Number(process.argv[2] || 3548);
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const listing = {
    id: "L",
    title: "Katun lokal",
    material: "Katun",
    composition: "Katun 100%",
    quantity: 500,
    condition: "Grade A",
    city: "Cimahi",
    askingPrice: 5800,
    contamination: "Belum diuji",
    source: "test",
    confidence: 90,
    status: "ACTIVE",
  };
  const requirement = {
    id: "R",
    companyId: "buyer-nusantara",
    title: "Kain",
    material: "Katun",
    composition: "Katun 100%",
    minQty: 100,
    maxQty: 600,
    condition: "Grade A",
    city: "Bandung",
    radius: 120,
    maxPrice: 6500,
    alternativePrice: 8000,
    processing: 350,
    status: "ACTIVE",
  };
  const deal = {
    id: "D",
    listingId: "L",
    requirementId: "R",
    status: "MATCHED",
    termsVersion: 0,
    entries: [],
    approvedProducer: false,
    approvedBuyer: false,
  };
  const state = { companyId: "producer-maju", listings: [], requirements: [], deals: [] };
  let parseStatus = 0,
    attempts = 0,
    confirms = 0;
  const calls = [];
  await page.route("**/api/**", async (route) => {
    const request = route.request(),
      path = new URL(request.url()).pathname;
    const respond = (json, status = 200) => route.fulfill({ json, status });
    if (path === "/api/demo-context") return respond({});
    if (path === "/api/auth/login") return respond({ authenticated: true, account: { id: "producer-maju", role: "producer" } });
    if (path === "/api/auth/logout") return respond({ ok: true });
    if (path === "/api/workspace") return respond({ state });
    if (path === "/api/demo-parse") {
      if (!parseStatus) return route.continue();
      return respond(
        {
          error: "Perlu koreksi",
          ...(parseStatus === 422 ? { listingId: "broken", status: "NEEDS_REVIEW" } : {}),
        },
        parseStatus,
      );
    }
    calls.push([request.method(), path, request.postData()]);
    if (path === "/api/listings/broken") {
      if (++attempts === 1) return respond({ error: "Simpan gagal" }, 400);
      return respond({ listing: { id: "broken", status: "NEEDS_REVIEW" } });
    }
    if (path === "/api/listings/broken/confirm") {
      if (++confirms === 1) return respond({ error: "Koreksi diperlukan" }, 409);
      return respond({ listing: { id: "broken", status: "ACTIVE" } });
    }
    if (path.endsWith("/discover"))
      return respond({ candidates: [], excluded: [{ reasons: ["Radius terlalu kecil"] }] });
    if (path === "/api/listings") return respond({ listing: { id: "created", status: "NEEDS_REVIEW" } }, 201);
    if (path.endsWith("/agent-run")) {
      if (state.companyId === "buyer-nusantara") {
        Object.assign(deal, { status: "PENDING_APPROVAL", termsVersion: 3, agreedPrice: 6200 });
        return respond({ status: deal.status, termsVersion: 3, provider: "mock" });
      }
      Object.assign(deal, { status: "NEEDS_HUMAN", reason: "Batas putaran tercapai" });
      return respond({ status: deal.status, reason: deal.reason, provider: "mock" });
    }
    if (path.endsWith("/offers")) {
      Object.assign(deal, {
        status: "PENDING_APPROVAL",
        termsVersion: deal.termsVersion + 1,
        agreedPrice: request.postDataJSON().unitPrice,
        approvedProducer: false,
        approvedBuyer: false,
      });
      return respond({ version: deal.termsVersion });
    }
    if (path.endsWith("/approvals")) {
      if (request.postDataJSON().termsVersion !== deal.termsVersion) return respond({}, 409);
      if (state.companyId === "producer-maju") deal.approvedProducer = true;
      else deal.approvedBuyer = true;
      if (deal.approvedProducer && deal.approvedBuyer) deal.status = "EXECUTED";
      return respond({ deal });
    }
    errors.push(path);
    return respond({}, 400);
  });
  const text = (value) => page.getByText(value, { exact: false }).first().waitFor();
  const click = (name) => page.getByRole("button", { name }).first().click();
  const field = (name) => page.getByLabel(name).first();
  const upload = async (name, data = "") =>
    page.locator("input[type=file]").setInputFiles({
      name,
      mimeType: name.endsWith("pdf") ? "application/pdf" : "text/csv",
      buffer: Buffer.from(data),
    });
  const fill = async () => {
    for (const [name, value] of Object.entries({
      "Nama material": "Sisa katun",
      "Jenis kain": "Katun",
      Komposisi: "Katun 100%",
      Kuantitas: "500",
      "Kota asal": "Cimahi",
      "Harga awal privat": "5800",
    }))
      await field(name).fill(value);
    await field("Kondisi").selectOption("Grade A");
  };
  await page.goto(origin + "/listings");
  await page.locator(".demo-account-card", { hasText: "PT Tekstil Maju Jaya" }).getByRole("button", { name: "Masuk Langsung" }).click();
  await text("Database API");
  await upload("empty.csv");
  await text("Dokumen kosong");
  await click("Batalkan perubahan");
  await upload("broken.pdf", "bad file");
  await text("Dokumen tidak terbaca");
  await click("Batalkan perubahan");
  await upload("partial.csv", "material,quantity\nKatun,500");
  await text("Lengkapi nama");
  assert.equal(await field("Jenis kain").inputValue(), "Katun");
  assert.equal(calls.length, 0);
  await click("Batalkan perubahan");
  await upload(
    "ok.csv",
    "material,composition,quantity,condition,city,harga\nKatun,Katun 100%,500,Grade A,Cimahi,5800",
  );
  await text("confidence");
  await text("Konfirmasi & aktifkan");
  assert.equal(calls.pop()[1], "/api/listings");
  const pdf = new PDFDocument();
  pdf.text(
    "Material: Katun\nKomposisi: Katun 100%\nQuantity: 500\nCondition: Grade A\nCity: Cimahi\nHarga: 5800",
  );
  pdf.end();
  const chunks = [];
  for await (const chunk of pdf) chunks.push(chunk);
  await upload("valid.pdf", Buffer.concat(chunks));
  await text("valid.pdf");
  await text("Konfirmasi & aktifkan");
  assert.equal(JSON.parse(calls.pop()[2]).sourceFileType, "PDF");
  console.log("Real parser: empty CSV, corrupt PDF, partial CSV, valid CSV and PDF passed");
  parseStatus = 422;
  await upload("bad.pdf", "bad");
  await text("Perlu koreksi");
  await fill();
  await click("Simpan untuk review");
  await text("Simpan gagal");
  assert.equal(await field("Kota asal").inputValue(), "Cimahi");
  await click("Simpan untuk review");
  const confirm = page.getByRole("button", { name: "Konfirmasi & aktifkan" });
  await confirm.waitFor();
  assert.ok(await confirm.isDisabled());
  await field("Kota asal").fill("Bandung");
  await click("Simpan untuk review");
  await field("Saya telah").check();
  await confirm.click();
  await text("Koreksi diperlukan");
  assert.equal(await field("Kota asal").inputValue(), "Bandung");
  assert.ok(!calls.some(([, path]) => path.endsWith("/discover")));
  await click("Simpan untuk review");
  await field("Saya telah").check();
  await confirm.click();
  await text("Radius terlalu kecil");
  assert.deepEqual(
    calls.map(([method]) => method),
    ["PATCH", "PATCH", "PATCH", "POST", "PATCH", "POST", "POST"],
  );
  assert.equal(JSON.parse(calls[2][2]).originCity, "Bandung");
  assert.equal(calls[3][2], null);
  for (parseStatus of [400, 503]) {
    await upload("bad.pdf");
    await text("Perlu koreksi");
    await fill();
    await click("Simpan untuk review");
    await confirm.waitFor();
    assert.equal(calls.at(-1)[1], "/api/listings");
  }
  console.log(
    "Mocked intake: 422 ID, failed PATCH, correction, 409, confirmation, NO_MATCH and 400/503 POST passed",
  );
  Object.assign(state, { listings: [listing], requirements: [requirement], deals: [deal] });
  await page.goto(origin + "/deals/D");
  await click("Jalankan negosiasi");
  await text("Batas putaran tercapai");
  assert.equal(await page.getByRole("button", { name: "Setujui syarat" }).count(), 0);
  assert.equal(calls.at(-1)[2], null);
  await field("Tawaran manual").fill("6100");
  await click("Kirim tawaran manual");
  await text("Setujui syarat");
  assert.equal(JSON.parse(calls.at(-1)[2]).unitPrice, 6100);
  console.log("Mocked agent handoff, manual offer and pending approval passed");
  async function approve() {
    await field("Saya memahami").check();
    await click("Setujui syarat");
    await text("Sudah disetujui");
  }
  async function dashboard(expected) {
    await page.goto(origin);
    await text("Database API");
    assert.equal(
      await page.locator('.stat-label:has-text("Material dialihkan") + strong').innerText(),
      expected,
    );
  }
  await approve();
  await click("Revisi harga");
  await text("Syarat versi 2");
  assert.ok(!(await field("Saya memahami").isChecked()));
  await approve();
  await dashboard("0 kg");
  state.companyId = "buyer-nusantara";
  await page.goto(origin + "/deals/D");
  await text("Syarat versi 2");
  assert.equal(await page.getByText("Harga awal privat Anda").count(), 0);
  await approve();
  await text("Kedua pihak menyetujui versi 2");
  await dashboard("500 kg");
  // Keep a reload pending across a switch, then release the old buyer's executed deal.
  const pendingReload = Promise.withResolvers();
  await page.route(
    "**/api/workspace",
    (route) => {
      pendingReload.resolve(route);
    },
    { times: 1 },
  );
  page.once("dialog", (dialog) => dialog.accept());
  await click("Reset atau muat ulang data");
  const oldReload = await pendingReload.promise;
  const nextWorkspace = Promise.withResolvers();
  await page.route(
    "**/api/workspace",
    (route) => {
      nextWorkspace.resolve(route);
    },
    { times: 1 },
  );
  await page.locator(".account-button").click();
  await page.locator(".account-menu").getByText("PT Sofa Nyaman Abadi").click();
  const switched = await nextWorkspace.promise;
  await text("Memuat workspace");
  assert.equal(await page.locator(".stat-label").count(), 0);
  await switched.fulfill({
    json: { state: { companyId: "buyer-sofa", deals: [], listings: [], requirements: [] } },
  });
  await page.locator(".account-button").getByText("PT Sofa Nyaman Abadi").waitFor();
  const finished = page.waitForEvent("requestfinished", (request) =>
    request.url().endsWith("/api/workspace"),
  );
  await oldReload.fulfill({ json: { state } });
  await finished;
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  assert.equal(await page.locator('.stat-label:has-text("Material dialihkan") + strong').innerText(), "0 kg");
  await page.route(
    "**/api/workspace",
    (route) => route.fulfill({ status: 500, json: { error: "Gagal beralih" } }),
    { times: 1 },
  );
  await page.locator(".account-button").click();
  await page.locator(".account-menu").getByText("PT Tekstil Maju Jaya").click();
  await text("Gagal beralih");
  assert.equal(await page.locator(".stat-label").count(), 0);
  console.log(
    "Mocked workspace: dashboard cleared during switch, late response ignored, failed switch closed",
  );
  Object.assign(deal, {
    status: "MATCHED",
    termsVersion: 0,
    agreedPrice: null,
    approvedBuyer: false,
    approvedProducer: false,
  });
  await page.goto(origin + "/deals/D");
  await click("Jalankan negosiasi");
  await text("Syarat versi 3");
  assert.ok(await page.getByRole("button", { name: "Setujui syarat" }).isDisabled());
  assert.deepEqual(errors, []);
  console.log("Mocked version change, dual approval and executed-only dashboard passed");
  await page.unrouteAll();
  const sessionWrites = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/demo-context") && request.method() === "POST")
      sessionWrites.push(request.url());
  });
  await page.addInitScript((stale) => {
    if (!sessionStorage.getItem("cleanDemo")) localStorage.setItem("reweave-demo-v1", JSON.stringify(stale));
    window.leaked = false;
    new MutationObserver(() => {
      if (document.body?.innerText.includes("Katun lokal")) window.leaked = true;
    }).observe(document, { subtree: true, childList: true, characterData: true });
  }, state);
  async function account(value) {
    await page.context().addCookies([{ name: "reweave_demo_company", value, url: origin, httpOnly: true }]);
  }
  await account("buyer-sofa");
  await page.goto(origin + "/deals/D");
  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await text("Deal tidak ditemukan");
    assert.equal(await page.evaluate(() => window.leaked), false);
    assert.equal((await (await page.request.get(origin + "/api/demo-context")).json()).id, "buyer-sofa");
  }
  await page.route("**/api/workspace", (route) =>
    route.fulfill({ status: 404, json: { error: "Workspace ditolak" } }),
  );
  await page.reload();
  await text("Workspace ditolak");
  assert.equal(await page.evaluate(() => window.leaked), false);
  await page.unrouteAll();
  await account("producer-maju");
  await page.goto(origin + "/listings");
  await text("Tambahkan material");
  await page.reload();
  await text("Tambahkan material");
  assert.equal((await (await page.request.get(origin + "/api/demo-context")).json()).id, "producer-maju");
  assert.deepEqual(sessionWrites, []);
  await page.locator(".account-button").click();
  await page.locator(".account-menu").getByText("PT Sofa Nyaman Abadi").click();
  await page.locator(".account-button").getByText("PT Sofa Nyaman Abadi").waitFor();
  await page.goto(origin + "/deals/D");
  await text("Deal tidak ditemukan");
  await page.reload();
  await text("Deal tidak ditemukan");
  assert.equal(await page.evaluate(() => window.leaked), false);
  assert.equal((await (await page.request.get(origin + "/api/demo-context")).json()).id, "buyer-sofa");
  assert.equal(sessionWrites.length, 1);
  await page.evaluate(() => {
    sessionStorage.setItem("cleanDemo", "1");
    localStorage.removeItem("reweave-demo-v1");
  });
  console.log(
    "Real session cookies: outsider denied, producer retained on navigation and reload, mocked workspace 404 closed",
  );
  await page.goto(origin + "/listings");
  await page.locator(".account-button").click();
  await page.locator(".account-menu").getByText("PT Tekstil Maju Jaya").click();
  await text("Tambahkan material");
  await page.reload();
  await text("Tambahkan material");
  assert.equal(sessionWrites.length, 2);
  await click("Sample A");
  await field("Saya telah").check();
  await confirm.click();
  await page.locator(".buyer-match").first().waitFor();
  assert.match(
    await page.locator(".match-reasons").first().innerText(),
    /Material.*Kualitas.*Volume.*Ekonomi.*Logistik/s,
  );
  await page.locator(".buyer-match button").first().click();
  await click("Jalankan negosiasi");
  await text("Setujui syarat");
  const downloaded = page.waitForEvent("download");
  await click("Unduh draft");
  assert.equal(await (await downloaded).failure(), null);
  await page.goto(origin + "/listings");
  await click("Sample B");
  await field("Saya telah").check();
  await confirm.click();
  await page.locator(".buyer-match button").first().click();
  await click("Jalankan negosiasi");
  await text("Sampel atau inspeksi");
  assert.deepEqual(errors, []);
  console.log("Local demo: scoring, negotiation, draft PDF download and Grade C rejection passed");
} finally {
  await browser.close();
}
