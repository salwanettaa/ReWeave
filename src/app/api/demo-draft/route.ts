import { draftSchema, generatePdf, downloadPdf } from "@/lib/server/draft";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const parsed = draftSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data draft tidak valid." }, { status: 400 });
  const d = parsed.data;
  const expected = d.materialValue + d.logistics + d.processing;
  if (Math.abs(d.materialValue - d.quantity * d.unitPrice) > 1 || Math.abs(d.landed - expected) > 1) return Response.json({ error: "Rincian biaya tidak konsisten." }, { status: 400 });
  return downloadPdf(await generatePdf(d), d.dealId, d.termsVersion);
}
