import type { NextRequest } from "next/server";
import { activeDemoAccount } from "@/lib/server/demo-context";
import { db, databaseAvailable } from "@/lib/server/db";
import { PDFParse } from "pdf-parse";
import { extractWasteText } from "@/lib/documents/extract";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const account = activeDemoAccount(request);
  if (account.role !== "producer") return Response.json({ error: "Hanya Producer dapat mengunggah." }, { status: 403 });
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "File tidak ditemukan." }, { status: 400 });
  if (file.size > 5 * 1024 * 1024) return Response.json({ error: "Ukuran file maksimal 5 MB." }, { status: 400 });
  if (!/\.(pdf|csv)$/i.test(file.name)) return Response.json({ error: "Gunakan file PDF atau CSV." }, { status: 400 });
  const format = /\.pdf$/i.test(file.name) ? "pdf" : "csv";
  let listing: ReturnType<typeof extractWasteText> | undefined;
  try {
    let text: string;
    if (format === "pdf") {
      const parser = new PDFParse({ data: new Uint8Array(await file.arrayBuffer()) });
      try { text = (await parser.getText()).text; } finally { await parser.destroy(); }
    } else text = await file.text();
    if (text.trim()) listing = extractWasteText(text, format);
  } catch {
    // Unreadable documents follow the same correction flow as missing fields.
  }
  if (listing && listing.material && listing.fieldConfidence.composition && listing.quantity > 0 &&
      listing.quantity <= 100000 && listing.askingPrice > 0 && listing.condition && listing.city) return Response.json({ listing });

  const unavailable = () => Response.json({ error: "Draft gagal disimpan. Gunakan input manual." }, { status: 503 });
  if (!databaseAvailable()) return unavailable();
  try {
    // Required database columns deliberately fail listingInput until a full correction.
    const draft = await db.wasteListing.create({ select: { id: true }, data: {
      producerCompanyId: account.companyId, status: "NEEDS_REVIEW", title: "Lengkapi dokumen",
      materialType: "", composition: "", quantity: 0, condition: "NEEDS_SORTING",
      dimensionsForm: "", contamination: "", availabilityDate: new Date(0), originCity: "",
      askingPricePrivate: 0, initialOfferPrice: 0,
      documents: { create: { fileName: file.name.slice(0, 255), fileType: format,
        parsedPayload: { correctionRequired: true }, fieldConfidence: listing?.fieldConfidence ?? { material: 0 } } },
    } });
    return Response.json({ error: "Dokumen tidak terbaca atau belum lengkap. Lengkapi manual.",
      listingId: draft.id, status: "NEEDS_REVIEW", listing }, { status: 422 });
  } catch { return unavailable(); }
}
