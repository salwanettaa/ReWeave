import { costView } from "@/lib/server/cost-view";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { databaseAvailable, db } from "@/lib/server/db";
import { activeDemoAccount } from "@/lib/server/demo-context";
import { prepareTerms } from "@/lib/server/deal-terms";

export const runtime = "nodejs";
function omitKeys<T extends object, K extends keyof T>(value: T, keys: readonly K[]): Omit<T, K> {
  return Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key as K))) as Omit<T, K>;
}
const offerInput = z.object({ unitPrice: z.number().int().positive(), termsVersion: z.number().int().nonnegative(), rationale: z.string().trim().min(3).max(500) });
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!databaseAvailable()) return Response.json({ error: "Database belum dikonfigurasi." }, { status: 503 });
  const parsed = offerInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Penawaran tidak valid." }, { status: 400 });
  const account = activeDemoAccount(request);
  const deal = await db.dealRoom.findUnique({ where: { id: (await params).id }, include: { listing: true, requirement: true } });
  if (!deal || (account.companyId !== deal.buyerCompanyId && account.companyId !== deal.producerCompanyId)) return Response.json({ error: "Deal tidak ditemukan." }, { status: 404 });
  if (deal.currentTermsVersion !== parsed.data.termsVersion) return Response.json({ error: "Versi syarat sudah berubah." }, { status: 409 });
  if (["EXECUTED", "REJECTED", "CANCELLED", "FAILED", "EXPIRED"].includes(deal.status)) return Response.json({ error: "Deal sudah ditutup." }, { status: 409 });
  const result = await prepareTerms(deal, deal.listing, deal.requirement, parsed.data.unitPrice, "HUMAN_OVERRIDE", parsed.data.rationale);
  if ("error" in result) {
    const costReview = result.review && costView({ ...result.review, quantity: result.review.quantityKg },
      deal.currentTermsVersion, account.role);
    return Response.json({ error: result.error, costReview }, { status: 409 });
  }
  const economics = account.role === "buyer"
    ? omitKeys(result.economics, ["producerNetBenefit"])
    : omitKeys(result.economics, ["comparableAlternativeCost", "buyerEstimatedSavings"]);
  return Response.json({ version: result.version, economics });
}
