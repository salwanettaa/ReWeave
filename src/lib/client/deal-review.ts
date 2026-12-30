import type { Deal, Role } from "@/lib/demo";

export type Cost = NonNullable<Deal["economic"]>;

export function visibleCost(
  cost: Cost | undefined,
  version: number,
  role: Role,
) {
  if (
    !cost ||
    cost.termsVersion !== version ||
    !(cost.quantity > 0) ||
    ![
      cost.quantity,
      cost.unitPrice,
      cost.material,
      cost.logistics,
      cost.processing,
      cost.landed,
    ].every((value) => Number.isFinite(value) && value >= 0)
  )
    return;
  const { quantity, unitPrice, material, logistics, processing, landed } = cost;
  return {
    quantity,
    unitPrice,
    material,
    logistics,
    processing,
    landed,
    alternative: role === "buyer" ? cost.alternative : undefined,
    savings: role === "buyer" ? cost.savings : undefined,
    producerNetBenefit:
      role === "producer" ? cost.producerNetBenefit : undefined,
  };
}

export function dealEvidence(deal: Deal) {
  const version = deal.termsVersion;
  const agreed =
    version > 0 &&
    deal.entries.some(
      (entry) =>
        entry.tool === "accept_offer" &&
        entry.status === "AGREED" &&
        entry.termsVersion === version,
    );
  const draft = deal.agreementDrafts?.find(
    (item) => item.termsVersion === version,
  );
  const hash =
    version > 0 &&
    draft &&
    ["READY_FOR_APPROVAL", "EXECUTED"].includes(draft.status) &&
    typeof draft.pdfSha256 === "string" &&
    /^[0-9a-f]{64}$/i.test(draft.pdfSha256)
      ? draft.pdfSha256.toLowerCase()
      : undefined;
  return { agreed, hash, voided: draft?.status === "VOID" };
}
