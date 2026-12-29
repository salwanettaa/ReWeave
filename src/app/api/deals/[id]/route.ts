import type { NextRequest } from "next/server";
import { databaseAvailable } from "@/lib/server/db";
import { getPartyDeal } from "@/lib/server/deal-access";

export const runtime = "nodejs";
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const { deal } = await getPartyDeal(request, (await params).id);
  if (!deal) return Response.json({ error: "Deal tidak ditemukan." }, { status: 404 });
  return Response.json({ deal });
}
