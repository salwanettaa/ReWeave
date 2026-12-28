import { PDFParse } from "pdf-parse";

export const runtime = "nodejs";

function capture(text: string, pattern: RegExp) { return text.match(pattern)?.[1]?.trim() ?? ""; }

export async function POST(request: Request) {
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "File tidak ditemukan." }, { status: 400 });
  if (file.size > 5 * 1024 * 1024) return Response.json({ error: "Ukuran file maksimal 5 MB." }, { status: 400 });
  if (!/\.(pdf|csv)$/i.test(file.name)) return Response.json({ error: "Gunakan file PDF atau CSV." }, { status: 400 });
  let text = "";
  try {
    if (/\.pdf$/i.test(file.name)) {
      const parser = new PDFParse({ data: new Uint8Array(await file.arrayBuffer()) });
      try { text = (await parser.getText()).text; } finally { await parser.destroy(); }
    } else text = await file.text();
  } catch { return Response.json({ error: "Dokumen tidak terbaca. Gunakan input manual." }, { status: 422 }); }
  if (!text.trim()) return Response.json({ error: "Dokumen kosong atau tidak memiliki teks. Gunakan input manual." }, { status: 422 });
  const quantity = Number(capture(text, /(?:quantity|kuantitas|berat|jumlah|volume)\s*[:;,]\s*([\d.,]+)/i).replace(/[^\d]/g, ""));
  const city = capture(text, /(?:city|kota|lokasi|origin|asal)\s*[:;,]\s*([A-Za-z ]+)/i) || "";
  const material = capture(text, /(?:material|jenis kain|jenis material)\s*[:;,]\s*([^\n;,]+)/i) || "";
  const composition = capture(text, /(?:composition|komposisi)\s*[:;,]\s*([^\n;,]+)/i) || "Belum diketahui";
  const condition = capture(text, /(?:condition|kondisi)\s*[:;,]\s*([^\n;,]+)/i) || "";
  const askingPrice = Number(capture(text, /(?:asking price|harga awal|harga minimum|harga)\s*[:;,]\s*(?:Rp\s*)?([\d.,]+)/i).replace(/[^\d]/g, "")) || 0;
  const fields = [quantity > 0, Boolean(city), Boolean(material), Boolean(condition)];
  const confidence = Math.round(fields.filter(Boolean).length / fields.length * 100);
  return Response.json({ listing: {
    title: material || "Material dari dokumen", material, composition, quantity: quantity || 0,
    condition, city, askingPrice, contamination: "Belum diuji", confidence,
  } });
}
