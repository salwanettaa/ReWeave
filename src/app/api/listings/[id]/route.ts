import type { NextRequest } from "next/server";
import { db, databaseAvailable } from "@/lib/server/db";
import { activeDemoAccount } from "@/lib/server/demo-context";
import { listingInput, listingPatch } from "@/lib/server/listing-schema";
import { z } from "zod";

export const runtime = "nodejs";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const account = activeDemoAccount(request);
  if (account.role !== "producer") return Response.json({ error: "Hanya akun Producer dapat mengubah listing." }, { status: 403 });
  const id = (await params).id;
  const current = await db.wasteListing.findFirst({ where: { id, producerCompanyId: account.companyId }, include: { documents: { select: { id: true } }, _count: { select: { deals: true } } } });
  if (!current) return Response.json({ error: "Listing tidak ditemukan." }, { status: 404 });
  if (current.status !== "NEEDS_REVIEW") return Response.json({ error: "Listing aktif tidak dapat diedit dari review intake." }, { status: 409 });
  if (current._count.deals > 0) return Response.json({ error: "Listing yang sudah terkait deal tidak dapat diubah." }, { status: 409 });

  const body = await request.json().catch(() => null);
  const metadata = z.object({ fieldConfidence: z.record(z.string(), z.number().min(0).max(100)).optional() }).safeParse(body);
  const patch = listingPatch.safeParse(body);
  if (!patch.success) return Response.json({ error: "Data material tidak valid.", issues: patch.error.issues }, { status: 400 });
  const merged = listingInput.safeParse({ ...current, ...patch.data });
  if (!merged.success) return Response.json({ error: "Data material tidak lengkap.", issues: merged.error.issues }, { status: 400 });

  const listing = await db.$transaction(async (tx) => {
    const updated = await tx.wasteListing.update({ where: { id }, data: patch.data });
    if (current.documents.length) {
      await tx.wasteDocument.updateMany({
        where: { listingId: id, reviewStatus: "PENDING" },
        data: {
          parsedPayload: { ...merged.data },
          ...(metadata.success && metadata.data.fieldConfidence ? { fieldConfidence: metadata.data.fieldConfidence } : {}),
        },
      });
    }
    return updated;
  });
  return Response.json({ listing });
}
