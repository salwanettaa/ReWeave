import { calculateEconomics } from "@/lib/engine/economics";

export type MatchListingInput = {
  status: string; materialType: string; primaryFiberPct: number | null;
  quantity: number; condition: string; contamination: string; initialOfferPrice: number;
};
export type MatchRequirementInput = {
  status: string; targetMaterial: string; acceptedAlternatives: string[];
  compositionMinPct: number; compositionMaxPct: number; acceptableCondition: string;
  minQty: number; maxQty: number; deliveryRadiusKm: number;
  processingCostPerKg: number;
  comparableAlternativeUnitCost: number | null;
};
export type MatchTariffInput = { distanceKm: number; ratePerKg: number; minCharge: number } | null;

export function scoreCandidate(listing: MatchListingInput, requirement: MatchRequirementInput, tariff: MatchTariffInput) {
  const accepted = [requirement.targetMaterial, ...requirement.acceptedAlternatives].map((value) => value.trim().toLowerCase());
  const materialMatches = accepted.includes(listing.materialType.trim().toLowerCase());
  const compositionKnown = listing.primaryFiberPct !== null;
  const compositionMatches = !compositionKnown || (listing.primaryFiberPct! >= requirement.compositionMinPct && listing.primaryFiberPct! <= requirement.compositionMaxPct);
  const volumeMatches = listing.quantity >= requirement.minQty;
  const routeMatches = tariff !== null && tariff.distanceKm <= requirement.deliveryRadiusKm;
  const reasons = [
    listing.status !== "ACTIVE" && "Listing belum aktif",
    requirement.status !== "ACTIVE" && "Kebutuhan Buyer tidak aktif",
    !materialMatches && "Jenis material tidak sesuai",
    !compositionMatches && "Komposisi serat di luar rentang",
    !volumeMatches && "Volume kurang dari minimum Buyer",
    requirement.acceptableCondition === "GRADE_A_NEW_OFFCUT" && listing.condition !== "GRADE_A_NEW_OFFCUT" && "Kualitas di bawah syarat Grade A Buyer",
    !tariff && "Tarif rute belum tersedia",
    tariff !== null && !routeMatches && "Lokasi di luar radius Buyer",
  ].filter(Boolean) as string[];
  const qualityGrade = listing.condition === "GRADE_A_NEW_OFFCUT" ? 25 : listing.condition === "GRADE_B_MINOR_DEFECT" ? 18 : 8;
  const quality = requirement.acceptableCondition === "GRADE_A_NEW_OFFCUT" && listing.condition !== "GRADE_A_NEW_OFFCUT" ? Math.min(qualityGrade, 10) : qualityGrade;
  const cost = tariff ? calculateEconomics({ quantityKg: Math.min(listing.quantity, requirement.maxQty), unitPrice: listing.initialOfferPrice, logisticsRatePerKg: tariff.ratePerKg, logisticsMinCharge: tariff.minCharge, processingCostPerKg: requirement.processingCostPerKg, comparableAlternativeUnitCost: requirement.comparableAlternativeUnitCost }) : null;
  const breakdown = {
    material: materialMatches ? (compositionKnown ? 30 : 23) : 0,
    quality: listing.contamination.toLowerCase().includes("perlu") ? Math.min(quality, 12) : quality,
    quantity: volumeMatches ? (listing.quantity <= requirement.maxQty ? 15 : 11) : 0,
    economic: cost?.buyerEstimatedSavings == null ? 10 : cost.buyerEstimatedSavings > 0 ? 20 : 5,
    logistics: routeMatches ? (tariff!.distanceKm < 100 ? 10 : 6) : 0,
  };
  const gaps = [
    !compositionKnown && "Komposisi belum terukur",
    listing.contamination.toLowerCase().includes("belum") && "Kontaminasi belum diverifikasi",
    requirement.acceptableCondition === "GRADE_A_NEW_OFFCUT" && listing.condition !== "GRADE_A_NEW_OFFCUT" && "Buyer meminta grade A; inspeksi diperlukan",
    cost?.buyerEstimatedSavings == null && "Biaya supplier pembanding tidak tersedia",
  ].filter(Boolean) as string[];
  return { eligible: reasons.length === 0, score: Object.values(breakdown).reduce((sum, value) => sum + value, 0), breakdown, reasons, gaps };
}
