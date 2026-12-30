import type { Listing, Requirement } from "@/lib/demo";

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { cache: "no-store", ...init });
  const payload = await response.json().catch(() => null) as ({ error?: string } & T) | null;
  if (!response.ok) throw new Error(payload?.error ?? `Permintaan gagal (${response.status}).`);
  if (!payload) throw new Error("Server mengirim respons kosong.");
  return payload;
}

function databaseCondition(condition: string) {
  if (condition === "Grade A") return "GRADE_A_NEW_OFFCUT";
  if (condition === "Grade C") return "NEEDS_SORTING";
  return "GRADE_B_MINOR_DEFECT";
}

export function requirementPayload(requirement: Pick<Requirement,
  "title" | "material" | "acceptedAlternatives" | "cottonMinPct" | "cottonMaxPct" | "minQty" | "maxQty" | "condition" | "city" | "radius" | "maxPrice" | "alternativePrice" | "processing"
>) {
  return {
    title: requirement.title,
    targetMaterial: requirement.material,
    acceptedAlternatives: requirement.acceptedAlternatives ?? [],
    compositionMinPct: requirement.cottonMinPct ?? 0,
    compositionMaxPct: requirement.cottonMaxPct ?? 100,
    acceptableCondition: databaseCondition(requirement.condition),
    minQty: requirement.minQty,
    maxQty: requirement.maxQty,
    maxPricePrivate: requirement.maxPrice,
    destinationCity: requirement.city,
    deliveryRadiusKm: requirement.radius,
    processingCapability: "Sortir dan persiapan sesuai kebutuhan",
    processingCostPerKg: requirement.processing,
    comparableAlternativeUnitCost: requirement.alternativePrice || null,
  };
}

export function listingPayload(listing: Listing, document?: { fileName: string; fileType: string }) {
  const cotton = listing.composition.match(/(?:katun|cotton)\s*(\d{1,3})\s*%|(?<!\d)(\d{1,3})\s*%\s*(?:katun|cotton)/i);
  const primaryFiberPct = cotton ? Number(cotton[1] ?? cotton[2]) : null;
  return {
    title: listing.title,
    materialType: listing.material,
    composition: listing.composition,
    primaryFiberPct,
    quantity: listing.quantity,
    condition: databaseCondition(listing.condition),
    dimensionsForm: "Potongan kain",
    contamination: listing.contamination || "Belum diuji",
    availabilityDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    originCity: listing.city,
    askingPricePrivate: listing.askingPrice,
    initialOfferPrice: Math.max(listing.askingPrice + 600, listing.askingPrice),
    preparationCost: 0,
    disposalCostSaved: 0,
    fieldConfidence: listing.fieldConfidence ?? { material: listing.confidence, composition: listing.confidence, quantity: listing.confidence, condition: listing.confidence, city: listing.confidence, askingPrice: listing.confidence },
    ...(document ? { sourceFileName: document.fileName, sourceFileType: document.fileType } : {}),
  };
}

export function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}
