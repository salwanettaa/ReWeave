import assert from "node:assert/strict";
import test from "node:test";
import { extractWasteText } from "../../src/lib/documents/extract";

test("CSV column headers produce fields and per-field confidence", () => {
  const extracted = extractWasteText("material,composition,quantity,condition,city,asking price\nKatun-Polyester,Katun 60% / Polyester 40%,500,Grade B,Cimahi,Rp5.800", "csv");
  assert.equal(extracted.material, "Katun-Polyester");
  assert.equal(extracted.quantity, 500);
  assert.equal(extracted.condition, "Baik / minor sort");
  assert.equal(extracted.askingPrice, 5800);
  assert.equal(extracted.confidence, 95);
  assert.ok(extracted.fieldConfidence.quantity > 0);
});

test("missing critical PDF fields remain unconfirmed", () => {
  const extracted = extractWasteText("Material: Katun-Polyester\nBerat: 500 kg", "pdf");
  assert.equal(extracted.quantity, 500);
  assert.equal(extracted.city, "");
  assert.equal(extracted.fieldConfidence.city, 0);
  assert.ok(extracted.confidence < 80);
});
