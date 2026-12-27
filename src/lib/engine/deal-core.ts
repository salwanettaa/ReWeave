export type DealParticipant = "BUYER" | "PRODUCER";
export type DealStatus = "NEGOTIATING" | "PENDING_APPROVAL" | "EXECUTED" | "FAILED";
export type ApprovalDecision = "APPROVED" | "REJECTED" | "INVALIDATED";

export type DealCoreErrorCode =
  | "INVALID_ECONOMIC_INPUT"
  | "INVALID_TERMS"
  | "TERMINAL_DEAL"
  | "TERMS_NOT_PENDING"
  | "STALE_TERMS_VERSION"
  | "NOT_A_PARTICIPANT"
  | "ALREADY_DECIDED";

export class DealCoreError extends Error {
  constructor(
    readonly code: DealCoreErrorCode,
    message: string
  ) {
    super(message);
    this.name = "DealCoreError";
  }
}

export type DealEconomicsInput = Readonly<{
  quantityKg: number;
  unitPrice: number;
  logisticsRatePerKg: number;
  logisticsMinimumCharge: number;
  processingCost: number;
  comparableAlternativeUnitCost: number | null;
  producerPreparationCost: number;
  producerDisposalCostSaved: number;
}>;

export type EconomicSnapshot = Readonly<{
  quantityKg: number;
  unitPrice: number;
  materialValue: number;
  logisticsCost: number;
  processingCost: number;
  buyerLandedCost: number;
  comparableAlternativeCost: number | null;
  buyerEstimatedSavings: number | null;
  producerNetBenefit: number;
}>;

export type BuyerEconomicView = Readonly<{
  participant: "BUYER";
  materialValue: number;
  logisticsCost: number;
  processingCost: number;
  buyerLandedCost: number;
  comparableAlternativeCost: number | null;
  buyerEstimatedSavings: number | null;
}>;

export type ProducerEconomicView = Readonly<{
  participant: "PRODUCER";
  materialValue: number;
  logisticsCost: number;
  processingCost: number;
  producerNetBenefit: number;
}>;

export type ParticipantEconomicView = BuyerEconomicView | ProducerEconomicView;

function roundCurrency(value: number): number {
  const rounded = Math.round(value);
  if (!Number.isSafeInteger(rounded)) {
    throw new DealCoreError("INVALID_ECONOMIC_INPUT", "Economic result exceeds the supported currency range.");
  }
  return rounded;
}

function assertNonNegativeFinite(name: string, value: number): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new DealCoreError("INVALID_ECONOMIC_INPUT", `${name} must be a finite, non-negative number.`);
  }
}

export function calculateDealEconomics(input: DealEconomicsInput): EconomicSnapshot {
  assertNonNegativeFinite("quantityKg", input.quantityKg);
  if (input.quantityKg === 0) {
    throw new DealCoreError("INVALID_ECONOMIC_INPUT", "quantityKg must be greater than zero.");
  }

  for (const [name, value] of [
    ["unitPrice", input.unitPrice],
    ["logisticsRatePerKg", input.logisticsRatePerKg],
    ["logisticsMinimumCharge", input.logisticsMinimumCharge],
    ["processingCost", input.processingCost],
    ["producerPreparationCost", input.producerPreparationCost],
    ["producerDisposalCostSaved", input.producerDisposalCostSaved],
  ] as const) {
    assertNonNegativeFinite(name, value);
  }

  if (input.comparableAlternativeUnitCost !== null) {
    assertNonNegativeFinite("comparableAlternativeUnitCost", input.comparableAlternativeUnitCost);
  }

  const materialValue = roundCurrency(input.quantityKg * input.unitPrice);
  const logisticsCost = Math.max(
    roundCurrency(input.logisticsMinimumCharge),
    roundCurrency(input.quantityKg * input.logisticsRatePerKg)
  );
  const processingCost = roundCurrency(input.processingCost);
  const buyerLandedCost = roundCurrency(materialValue + logisticsCost + processingCost);
  const comparableAlternativeCost =
    input.comparableAlternativeUnitCost === null
      ? null
      : roundCurrency(input.quantityKg * input.comparableAlternativeUnitCost);
  const buyerEstimatedSavings =
    comparableAlternativeCost === null
      ? null
      : roundCurrency(comparableAlternativeCost - buyerLandedCost);
  const producerNetBenefit = roundCurrency(
    materialValue + input.producerDisposalCostSaved - input.producerPreparationCost
  );

  return Object.freeze({
    quantityKg: input.quantityKg,
    unitPrice: input.unitPrice,
    materialValue,
    logisticsCost,
    processingCost,
    buyerLandedCost,
    comparableAlternativeCost,
    buyerEstimatedSavings,
    producerNetBenefit,
  });
}

export function projectEconomicSnapshot(
  snapshot: EconomicSnapshot,
  participant: DealParticipant
): ParticipantEconomicView {
  if (participant === "BUYER") {
    return Object.freeze({
      participant,
      materialValue: snapshot.materialValue,
      logisticsCost: snapshot.logisticsCost,
      processingCost: snapshot.processingCost,
      buyerLandedCost: snapshot.buyerLandedCost,
      comparableAlternativeCost: snapshot.comparableAlternativeCost,
      buyerEstimatedSavings: snapshot.buyerEstimatedSavings,
    });
  }

  return Object.freeze({
    participant,
    materialValue: snapshot.materialValue,
    logisticsCost: snapshot.logisticsCost,
    processingCost: snapshot.processingCost,
    producerNetBenefit: snapshot.producerNetBenefit,
  });
}

export type DealTerms = Readonly<{
  unitPrice: number;
  quantityKg: number;
  processingCost: number;
  qualityTerms: string;
  deliveryTerms: string;
}>;

export type OfferTermsVersion = Readonly<{
  version: number;
  terms: DealTerms;
}>;

export type DealApproval = Readonly<{
  companyId: string;
  termsVersion: number;
  decision: ApprovalDecision;
}>;

function validateDealTerms(terms: DealTerms): void {
  for (const [name, value] of [
    ["unitPrice", terms.unitPrice],
    ["quantityKg", terms.quantityKg],
    ["processingCost", terms.processingCost],
  ] as const) {
    if (!Number.isFinite(value) || value < 0) {
      throw new DealCoreError("INVALID_TERMS", `${name} must be a finite, non-negative number.`);
    }
  }

  if (terms.quantityKg === 0) {
    throw new DealCoreError("INVALID_TERMS", "quantityKg must be greater than zero.");
  }
  if (
    typeof terms.qualityTerms !== "string" ||
    !terms.qualityTerms.trim() ||
    typeof terms.deliveryTerms !== "string" ||
    !terms.deliveryTerms.trim()
  ) {
    throw new DealCoreError("INVALID_TERMS", "qualityTerms and deliveryTerms must not be empty.");
  }
}

export type DealCoreState = Readonly<{
  buyerCompanyId: string;
  producerCompanyId: string;
  status: DealStatus;
  currentTermsVersion: number;
  termsVersions: readonly OfferTermsVersion[];
  approvals: readonly DealApproval[];
}>;

function immutableState(state: DealCoreState): DealCoreState {
  return Object.freeze({
    ...state,
    termsVersions: Object.freeze(
      state.termsVersions.map((entry) =>
        Object.freeze({ version: entry.version, terms: Object.freeze({ ...entry.terms }) })
      )
    ),
    approvals: Object.freeze(state.approvals.map((approval) => Object.freeze({ ...approval }))),
  });
}

export function createDealCoreState(
  buyerCompanyId: string,
  producerCompanyId: string
): DealCoreState {
  if (!buyerCompanyId || !producerCompanyId || buyerCompanyId === producerCompanyId) {
    throw new DealCoreError("NOT_A_PARTICIPANT", "A deal needs two distinct participant companies.");
  }

  return immutableState({
    buyerCompanyId,
    producerCompanyId,
    status: "NEGOTIATING",
    currentTermsVersion: 0,
    termsVersions: [],
    approvals: [],
  });
}

export function appendTermsVersion(state: DealCoreState, terms: DealTerms): DealCoreState {
  if (state.status === "EXECUTED" || state.status === "FAILED") {
    throw new DealCoreError("TERMINAL_DEAL", "Terms cannot change after the deal has ended.");
  }
  validateDealTerms(terms);

  const version = state.currentTermsVersion + 1;
  const invalidations = state.approvals
    .filter((approval) => approval.termsVersion === state.currentTermsVersion && approval.decision !== "INVALIDATED")
    .map((approval) => ({ ...approval, decision: "INVALIDATED" as const }));

  return immutableState({
    ...state,
    status: "PENDING_APPROVAL",
    currentTermsVersion: version,
    termsVersions: [...state.termsVersions, { version, terms }],
    approvals: [...state.approvals, ...invalidations],
  });
}

export function recordDealApproval(
  state: DealCoreState,
  input: Readonly<{
    companyId: string;
    termsVersion: number;
    decision: "APPROVED" | "REJECTED";
  }>
): DealCoreState {
  if (state.status !== "PENDING_APPROVAL") {
    throw new DealCoreError("TERMS_NOT_PENDING", "The deal is not waiting for approval.");
  }
  if (input.termsVersion !== state.currentTermsVersion) {
    throw new DealCoreError("STALE_TERMS_VERSION", "Approval must target the current terms version.");
  }
  if (input.companyId !== state.buyerCompanyId && input.companyId !== state.producerCompanyId) {
    throw new DealCoreError("NOT_A_PARTICIPANT", "Only a company in this deal can approve it.");
  }
  if (
    state.approvals.some(
      (approval) =>
        approval.companyId === input.companyId &&
        approval.termsVersion === input.termsVersion &&
        approval.decision !== "INVALIDATED"
    )
  ) {
    throw new DealCoreError("ALREADY_DECIDED", "This company already decided on the current terms.");
  }

  const approvals = [...state.approvals, input];
  const status: DealStatus =
    input.decision === "REJECTED"
      ? "FAILED"
      : [state.buyerCompanyId, state.producerCompanyId].every((companyId) =>
            approvals.some(
              (approval) =>
                approval.companyId === companyId &&
                approval.termsVersion === state.currentTermsVersion &&
                approval.decision === "APPROVED"
            )
          )
        ? "EXECUTED"
        : "PENDING_APPROVAL";

  return immutableState({ ...state, status, approvals });
}
