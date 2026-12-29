import { PDFParse } from "pdf-parse";
import { extractWasteText } from "@/lib/documents/extract";

export const runtime = "nodejs";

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
  return Response.json({ listing: extractWasteText(text, /\.pdf$/i.test(file.name) ? "pdf" : "csv") });
}
