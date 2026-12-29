import type { NextRequest } from "next/server";
import { db, databaseAvailable } from "@/lib/server/db";
import { activeDemoAccount } from "@/lib/server/demo-context";

export const runtime = "nodejs";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const account = activeDemoAccount(request);
  if (account.role !== "producer") return Response.json({ error: "Hanya akun Producer dapat mengonfirmasi listing." }, { status: 403 });
  const { id } = await params;
  const listing = await db.wasteListing.findFirst({ where: { id, producerCompanyId: account.companyId } });
  if (!listing) return Response.json({ error: "Listing tidak ditemukan." }, { status: 404 });
  if (listing.status !== "NEEDS_REVIEW") return Response.json({ error: "Listing tidak dalam status review." }, { status: 409 });
  const today = new Date(); today.setHours(0, 0, 0, 0);
  if (!listing.materialType.trim() || !listing.originCity.trim() || listing.quantity <= 0 || !listing.condition || listing.availabilityDate < today) return Response.json({ error: "Field kritis belum lengkap atau ketersediaan telah lewat." }, { status: 400 });
  const confirmed = await db.$transaction(async (tx) => {
    await tx.wasteDocument.updateMany({ where: { listingId: id }, data: { reviewStatus: "CONFIRMED" } });
    return tx.wasteListing.update({ where: { id }, data: { status: "ACTIVE" } });
  });
  return Response.json({ listing: confirmed });
}
