import type { NextRequest } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";
import { db, databaseAvailable } from "@/lib/server/db";
import { activeDemoAccount } from "@/lib/server/demo-context";

export const runtime = "nodejs";
const decisionInput = z.object({ decision: z.enum(["APPROVED", "REJECTED"]), termsVersion: z.number().int().positive(), acknowledged: z.boolean() }).refine((value) => value.decision === "REJECTED" || value.acknowledged, { message: "Syarat wajib diakui sebelum menyetujui." });

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const parsed = decisionInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Keputusan dan pengakuan syarat wajib diisi." }, { status: 400 });
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) return Response.json({ error: "Deal tidak ditemukan." }, { status: 404 });
  const account = activeDemoAccount(request);
  try {
    const result = await db.$transaction(async (tx) => {
      // Serialize decisions with other approvals and terms updates for this deal.
      // READ COMMITTED gives the next query a fresh snapshot after waiting for the lock.
      const locked = await tx.$queryRaw<{ deal_id: string }[]>`
        SELECT deal_id FROM "DealRoom"
        WHERE deal_id = ${id}::uuid
          AND (producer_company_id = ${account.companyId}::uuid OR buyer_company_id = ${account.companyId}::uuid)
        FOR UPDATE
      `;
      if (!locked.length) return { error: "Deal tidak ditemukan.", status: 404 as const };
      const deal = await tx.dealRoom.findUnique({ where: { id }, include: { agreementDrafts: { where: { termsVersion: parsed.data.termsVersion } }, economicSnapshots: { where: { termsVersion: parsed.data.termsVersion } } } });
      if (!deal || (account.companyId !== deal.producerCompanyId && account.companyId !== deal.buyerCompanyId)) return { error: "Deal tidak ditemukan.", status: 404 as const };
      if (deal.currentTermsVersion !== parsed.data.termsVersion) return { error: "Versi syarat sudah berubah.", status: 409 as const };
      if (deal.status !== "PENDING_APPROVAL") return { error: "Deal tidak menunggu approval.", status: 409 as const };
      if (!deal.agreementDrafts.length || !deal.economicSnapshots.length) return { error: "Draft dan kalkulasi ekonomi wajib tersedia.", status: 409 as const };
      const user = await tx.user.findFirst({ where: { companyId: account.companyId, demoId: `demo-${account.id}` } });
      if (!user) return { error: "Akun demo belum di-seed.", status: 409 as const };
      const prior = await tx.approval.findFirst({
        where: { dealId: id, companyId: account.companyId, termsVersion: deal.currentTermsVersion, decision: { not: "INVALIDATED" } },
        select: { id: true },
      });
      if (prior) return { error: "Perusahaan sudah memutuskan versi ini.", status: 409 as const };
      await tx.approval.create({ data: { dealId: id, companyId: account.companyId, approverUserId: user.id, termsVersion: deal.currentTermsVersion, decision: parsed.data.decision } });
      if (parsed.data.decision === "REJECTED") {
        await tx.dealRoom.update({ where: { id }, data: { status: "REJECTED", closeReason: "Ditolak oleh salah satu pihak." } });
        return { status: "REJECTED" };
      }
      const approvals = await tx.approval.findMany({ where: { dealId: id, termsVersion: deal.currentTermsVersion, decision: "APPROVED", companyId: { in: [deal.producerCompanyId, deal.buyerCompanyId] } }, select: { companyId: true } });
      const both = new Set(approvals.map((item) => item.companyId)).size === 2;
      if (both) {
        await tx.dealRoom.update({ where: { id }, data: { status: "EXECUTED" } });
        await tx.agreementDraft.update({ where: { dealId_termsVersion: { dealId: id, termsVersion: deal.currentTermsVersion } }, data: { status: "EXECUTED" } });
      }
      return { status: both ? "EXECUTED" : "PENDING_APPROVAL" };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
    if (typeof result.error === "string") return Response.json({ error: result.error }, { status: result.status === 404 ? 404 : 409 });
    return Response.json(result);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") return Response.json({ error: "Approval bersamaan; silakan ulangi." }, { status: 409 });
    throw error;
  }
}
