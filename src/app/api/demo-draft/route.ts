import PDFDocument from "pdfkit";
import { z } from "zod";

export const runtime = "nodejs";

const draftSchema = z.object({
  dealId: z.string().max(80), termsVersion: z.number().int().positive(),
  producer: z.string().max(120), buyer: z.string().max(120), material: z.string().max(200),
  quantity: z.number().positive(), unitPrice: z.number().positive(), materialValue: z.number().nonnegative(),
  logistics: z.number().nonnegative(), processing: z.number().nonnegative(), landed: z.number().nonnegative(),
  cityFrom: z.string().max(100), cityTo: z.string().max(100),
});

export async function POST(request: Request) {
  const parsed = draftSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data draft tidak valid." }, { status: 400 });
  const d = parsed.data;
  const expected = d.materialValue + d.logistics + d.processing;
  if (Math.abs(d.materialValue - d.quantity * d.unitPrice) > 1 || Math.abs(d.landed - expected) > 1) return Response.json({ error: "Rincian biaya tidak konsisten." }, { status: 400 });
  return renderDraft(d);
}

export async function renderDraft(d: z.infer<typeof draftSchema>) {
  const doc = new PDFDocument({ size: "A4", margin: 56 });
  const chunks: Uint8Array[] = [];
  doc.on("data", (chunk: Uint8Array) => chunks.push(chunk));
  const finished = new Promise<Uint8Array>((resolve, reject) => { doc.on("end", () => resolve(Buffer.concat(chunks))); doc.on("error", reject); });
  const money = (value: number) => `Rp${Math.round(value).toLocaleString("id-ID")}`;
  doc.rect(0, 0, 595, 18).fill("#612c91");
  doc.fillColor("#2d1748").fontSize(24).font("Helvetica-Bold").text("ReWeave", 56, 57);
  doc.fillColor("#71806d").fontSize(10).font("Helvetica").text("CIRCULAR MATERIAL EXCHANGE - SYNTHETIC DEMO", 56, 90);
  doc.moveTo(56, 112).lineTo(539, 112).strokeColor("#dce5d9").stroke();
  doc.fillColor("#2d1748").fontSize(18).font("Helvetica-Bold").text("Draft Memorandum of Understanding", 56, 140);
  doc.fillColor("#647067").fontSize(10).font("Helvetica").text(`${d.dealId}  |  Terms version ${d.termsVersion}  |  DRAFT`, 56, 170);
  const rows = [
    ["Producer", d.producer], ["Buyer", d.buyer], ["Material", d.material],
    ["Quantity", `${d.quantity.toLocaleString("id-ID")} kg`], ["Origin / destination", `${d.cityFrom} / ${d.cityTo}`],
    ["Unit price", `${money(d.unitPrice)} per kg`], ["Material value", money(d.materialValue)],
    ["Estimated logistics", money(d.logistics)], ["Estimated processing", money(d.processing)],
    ["Estimated landed cost", money(d.landed)],
  ];
  let y = 215;
  for (const [label, value] of rows) {
    doc.fillColor("#657269").font("Helvetica").fontSize(10).text(label, 56, y);
    doc.fillColor("#2d1748").font("Helvetica-Bold").text(value, 244, y, { width: 295 });
    doc.moveTo(56, y + 22).lineTo(539, y + 22).strokeColor("#e5e9e4").stroke();
    y += 35;
  }
  doc.fillColor("#365d36").fontSize(10).font("Helvetica-Bold").text("Review and approval", 56, 587);
  doc.fillColor("#59665d").font("Helvetica").fontSize(10).text("Both companies must approve the same terms version in ReWeave before the demo deal is marked executed. Material quality and shipping estimates require independent confirmation.", 56, 608, { width: 480, lineGap: 4 });
  doc.fillColor("#9aa79d").fontSize(9).text("Synthetic data only. This draft is not a binding legal contract or proof of payment or delivery.", 56, 747, { width: 480 });
  doc.end();
  const bytes = await finished;
  return new Response(new Uint8Array(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${d.dealId}-draft-v${d.termsVersion}.pdf"` } });
}
