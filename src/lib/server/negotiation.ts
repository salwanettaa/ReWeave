import type { DealRoom, LogisticsTariff, MaterialRequirement, Prisma, WasteListing } from "@/generated/prisma/client";
import { calculateEconomics } from "@/lib/engine/economics";
import type { createAdvisor, Action } from "./agent-provider";

type Deal = Pick<DealRoom, "id" | "roundCount" | "maxRounds"> & {
  listing: Pick<WasteListing, "quantity" | "condition" | "contamination" | "initialOfferPrice" | "askingPricePrivate" | "preparationCost" | "disposalCostSaved">;
  requirement: Pick<MaterialRequirement, "minQty" | "maxQty" | "acceptableCondition" | "maxPricePrivate" | "processingCostPerKg" | "comparableAlternativeUnitCost">;
};
export type Trace = {
  messages: Prisma.AgentMessageCreateManyInput[];
  logs: Prisma.ToolExecutionLogCreateManyInput[];
  rounds: number;
};

export async function negotiate(deal: Deal, tariff: Pick<LogisticsTariff, "ratePerKg" | "minCharge"> | null, advise: ReturnType<typeof createAdvisor>) {
  const { listing: seller, requirement: buyer, id: dealId } = deal;
  const trace: Trace = { messages: [], logs: [], rounds: deal.roundCount };
  const quantity = Math.min(seller.quantity, buyer.maxQty);
  let provider = "deterministic-demo";
  let unitPrice = seller.initialOfferPrice;
  const review = (reason: string) => {
    trace.messages.push({ dealId, roundNumber: trace.rounds, agentRole: "SYSTEM", message: reason, requestedAction: "request_review", status: "NEEDS_HUMAN" });
    return { trace, provider, reason, status: "NEEDS_HUMAN" } as const;
  };
  if (!tariff) return review("Tarif logistik belum tersedia.");
  if (quantity < buyer.minQty) return review("Kuantitas belum memenuhi kebutuhan.");
  if (seller.condition === "NEEDS_SORTING" || /belum/i.test(seller.contamination) ||
      (buyer.acceptableCondition === "GRADE_A_NEW_OFFCUT" && seller.condition !== buyer.acceptableCondition)) {
    const reason = "Perlu inspeksi kualitas dan kontaminasi.";
    trace.messages.push({ dealId, roundNumber: trace.rounds, agentRole: "BUYER_AGENT", message: reason,
      requestedAction: "request_inspection", status: "NEEDS_INFORMATION" });
    return { trace, provider, reason, status: "NEEDS_INFORMATION" } as const;
  }
  const quote = (price: number) => calculateEconomics({
    quantityKg: quantity, unitPrice: price, logisticsRatePerKg: tariff.ratePerKg, logisticsMinCharge: tariff.minCharge,
    processingCostPerKg: buyer.processingCostPerKg, comparableAlternativeUnitCost: buyer.comparableAlternativeUnitCost,
    preparationCost: seller.preparationCost, disposalCostSaved: seller.disposalCostSaved,
  });
  const viable = (price: number) => price > 0 && price <= buyer.maxPricePrivate && (quote(price).buyerEstimatedSavings ?? 0) >= 0;
  const limit = Math.min(3, deal.maxRounds - deal.roundCount);
  for (let step = 1; step <= limit; step++) {
    const roundNumber = ++trace.rounds;
    const agentRole = step === 2 ? "BUYER_AGENT" : "PRODUCER_AGENT";
    const started = Date.now();
    const log = (toolName: string, sanitizedOutput: Prisma.InputJsonObject, success = true) => {
      trace.logs.push({ dealId, agentRole, llmProvider: provider, toolName, sanitizedInput: { roundNumber, quantity },
        sanitizedOutput, success, durationMs: Date.now() - started });
    };
    const economics = quote(unitPrice);
    const actions: Action[] = [];
    let counter = 0;
    if (step === 2) {
      log("check_production_needs", { quantity });
      log("calculate_logistics_cost", { logisticsCost: economics.logisticsCost });
      log("calculate_buyer_total_cost", { landedCost: economics.buyerLandedCost, processingCost: economics.processingCost });
      // Public concession schedule. Never copy a confidential ceiling into a counter.
      counter = [90, 85, 80, 75].map(pct => Math.floor(unitPrice * pct / 100)).find(viable) ?? 0;
      if (counter) actions.push("submit_counter_offer");
      if (viable(unitPrice)) actions.push("accept_offer");
      if (!actions.length) return {
        ...review("Biaya termasuk ongkir dan proses perlu ditinjau. Total awal Rp " + economics.buyerLandedCost + "."),
        economics,
      };
    } else {
      const ok = unitPrice >= seller.askingPricePrivate && economics.producerNetBenefit >= 0;
      log("calculate_producer_benefit", { viable: ok }, ok);
      if (!ok) return review("Penawaran memerlukan peninjauan Producer.");
      actions.push(step === 1 ? "submit_offer" : "accept_offer");
    }
    actions.push("request_review");
    const decision = await advise({ role: agentRole, round: roundNumber, quantity, unitPrice, actions,
      ...(step === 2 ? { landedCost: economics.buyerLandedCost, counterPrice: counter || undefined } : {}) });
    provider = decision.provider;
    const action = decision.action;
    log(action, { action });
    if (action === "request_review") return review("Agen meminta tinjauan manusia.");
    if (action === "submit_counter_offer") unitPrice = counter;
    const message = action === "submit_offer" ? "Penawaran awal setelah evaluasi manfaat."
      : action === "submit_counter_offer" ? "Penawaran balik dengan syarat inspeksi dan sortir."
      : "Penawaran disepakati untuk persetujuan kedua pihak.";
    trace.messages.push({ dealId, roundNumber, agentRole, message, structuredOffer: { unitPrice }, requestedAction: action, status: "COMPLETE" });
    if (action === "accept_offer") {
      log("generate_contract_draft", { approvalRequired: true });
      return { trace, provider, status: "PENDING_APPROVAL", unitPrice,
        proposer: step === 2 ? "PRODUCER_AGENT" : "BUYER_AGENT" } as const;
    }
  }
  return review("Batas putaran negosiasi tercapai.");
}
