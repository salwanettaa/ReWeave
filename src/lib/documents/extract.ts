import { parse } from "csv-parse/sync";

export type ExtractedField = "material" | "composition" | "quantity" | "condition" | "city" | "askingPrice";
export type FieldConfidence = Record<ExtractedField, number>;

const labels: Record<ExtractedField, string[]> = {
  material: ["material", "material type", "jenis kain", "jenis material"],
  composition: ["composition", "komposisi"],
  quantity: ["quantity", "kuantitas", "berat", "jumlah", "volume"],
  condition: ["condition", "kondisi", "grade"],
  city: ["city", "kota", "lokasi", "origin", "asal"],
  askingPrice: ["asking price", "harga awal", "harga minimum", "harga"],
};

function normalizeKey(value: string) { return value.trim().toLowerCase().replace(/[_\s-]+/g, " "); }

function readRows(text: string): Record<string, string>[] {
  try {
    const rows = parse(text, { columns: true, skip_empty_lines: true, bom: true, trim: true, relax_column_count: true }) as Record<string, unknown>[];
    return rows.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [normalizeKey(key), String(value ?? "").trim()])));
  } catch { return []; }
}

function labeledValue(text: string, field: ExtractedField): string {
  for (const line of text.split(/\r?\n/)) {
    const divider = line.search(/[:;,]/);
    if (divider < 0) continue;
    const label = normalizeKey(line.slice(0, divider));
    if (labels[field].includes(label)) return line.slice(divider + 1).trim();
  }
  return "";
}

function valueFromRow(row: Record<string, string>, field: ExtractedField) {
  for (const label of labels[field]) {
    const value = row[normalizeKey(label)];
    if (value) return value;
  }
  return "";
}

function parseAmount(value: string) {
  const digits = value.replace(/[^\d.,]/g, "");
  if (!digits) return 0;
  const decimal = /,\d{1,2}$/.test(digits) || (/^\d+\.\d{1,2}$/.test(digits) && !digits.includes(","));
  const normalized = decimal ? digits.replace(/\./g, "").replace(",", ".") : digits.replace(/[.,]/g, "");
  const amount = Number(normalized);
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

export function extractWasteText(text: string, format: "pdf" | "csv") {
  const row = format === "csv" ? readRows(text)[0] ?? {} : {};
  const get = (field: ExtractedField) => valueFromRow(row, field) || labeledValue(text, field);
  const material = get("material");
  const composition = get("composition");
  const quantity = parseAmount(get("quantity"));
  const rawCondition = get("condition");
  const condition = /grade\s*a/i.test(rawCondition) ? "Grade A" : /grade\s*c/i.test(rawCondition) ? "Grade C" : /grade\s*b/i.test(rawCondition) ? "Baik / minor sort" : rawCondition;
  const city = get("city");
  const askingPrice = parseAmount(get("askingPrice"));
  const fieldConfidence: FieldConfidence = {
    material: material ? 96 : 0,
    composition: composition ? 92 : 0,
    quantity: quantity ? 97 : 0,
    condition: condition ? 91 : 0,
    city: city ? 95 : 0,
    askingPrice: askingPrice ? 85 : 0,
  };
  const critical: ExtractedField[] = ["material", "quantity", "condition", "city"];
  const confidence = Math.round(critical.reduce((sum, field) => sum + fieldConfidence[field], 0) / critical.length);
  return {
    title: material || "Material dari dokumen",
    material,
    composition: composition || "Belum diketahui",
    quantity,
    condition,
    city,
    askingPrice,
    contamination: "Belum diuji",
    confidence,
    fieldConfidence,
  };
}
