import type { NextRequest } from "next/server";
import { db, databaseAvailable } from "@/lib/server/db";
import { activeDemoAccount } from "@/lib/server/demo-context";
import { requirementInput, requirementPatch } from "@/lib/server/requirement-schema";

export const runtime = "nodejs";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const account = activeDemoAccount(request);
  if (account.role !== "buyer") return Response.json({ error: "Hanya akun Buyer dapat mengubah kebutuhan." }, { status: 403 });
  const { id } = await params;
  const current = await db.materialRequirement.findFirst({ where: { id, buyerCompanyId: account.companyId }, include: { _count: { select: { deals: true } } } });
  if (!current) return Response.json({ error: "Kebutuhan tidak ditemukan." }, { status: 404 });
  const parsed = requirementPatch.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Data perubahan tidak valid.", issues: parsed.error.issues }, { status: 400 });
  const merged = requirementInput.safeParse({ ...current, ...parsed.data });
  if (!merged.success) return Response.json({ error: "Rentang kebutuhan tidak valid.", issues: merged.error.issues }, { status: 400 });
  if (current._count.deals > 0 && Object.keys(parsed.data).some((key) => key !== "status")) return Response.json({ error: "Kebutuhan yang sudah terkait deal tidak dapat diubah. Buat profil baru untuk spesifikasi baru." }, { status: 409 });
  const requirement = await db.materialRequirement.update({ where: { id }, data: parsed.data });
  return Response.json({ requirement });
}
