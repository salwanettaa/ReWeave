import { calculateEconomics } from "@/lib/engine/economics";

export type Role = "buyer" | "producer";
export type ListingStatus = "NEEDS_REVIEW" | "ACTIVE";
export type DealStatus = "NEEDS_INFORMATION" | "AGREED" | "NEEDS_HUMAN" | "MATCHED" | "PENDING_APPROVAL" | "EXECUTED" | "FAILED" | "REJECTED";

export type Company = { id: string; name: string; city: string; role: Role; initials: string };
export type Requirement = {
  id: string; companyId: string; title: string; material: string; composition: string;
  acceptedAlternatives?: string[]; cottonMinPct?: number; cottonMaxPct?: number;
  minQty: number; maxQty: number; condition: string; city: string; radius: number;
  maxPrice: number; alternativePrice: number; processing: number; status: "ACTIVE" | "PAUSED";
};
export type Listing = {
  id: string; title: string; material: string; composition: string; quantity: number;
  condition: string; city: string; askingPrice: number; status: ListingStatus;
  source: string; confidence: number; contamination: string;
  fieldConfidence?: Partial<Record<"material" | "composition" | "quantity" | "condition" | "city" | "askingPrice", number>>;
};
export type AgentEntry = { status?: string; termsVersion?: number; agent: "Producer Agent" | "Buyer Agent" | "System"; text: string; tool: string; price?: number };
export type Deal = {
  id: string; listingId: string; requirementId: string; status: DealStatus;
  termsVersion: number; agreedPrice?: number; approvedProducer: boolean; approvedBuyer: boolean;
  entries: AgentEntry[]; reason?: string;
  agreementDrafts?: Array<{ termsVersion: number; status: string; pdfSha256?: string | null }>;
  economic?: {
    termsVersion?: number;
    quantity: number; unitPrice: number; material: number; logistics: number; processing: number; landed: number;
    alternative?: number | null; savings?: number | null; producerNetBenefit?: number;
  };
};
export type DemoState = { companyId: string; requirements: Requirement[]; listings: Listing[]; deals: Deal[] };

export const companies: Company[] = [
  { id: "buyer-nusantara", name: "CV Furnitur Nusantara", city: "Bandung", role: "buyer", initials: "FN" },
  { id: "buyer-sofa", name: "PT Sofa Nyaman Abadi", city: "Jakarta", role: "buyer", initials: "SN" },
  { id: "buyer-kreasi", name: "UD Kreasi Tekstil", city: "Semarang", role: "buyer", initials: "KT" },
  { id: "producer-maju", name: "PT Tekstil Maju Jaya", city: "Cimahi", role: "producer", initials: "TM" },
];

export const initialState: DemoState = {
  companyId: "buyer-nusantara",
  requirements: [
    { id: "REQ-001", companyId: "buyer-nusantara", title: "Kain pelapis sofa & upholstery", material: "Katun-Polyester", composition: "Katun 60% / Polyester 40%", acceptedAlternatives: ["Katun"], cottonMinPct: 50, cottonMaxPct: 70, minQty: 300, maxQty: 800, condition: "Baik / minor sort", city: "Bandung", radius: 120, maxPrice: 6500, alternativePrice: 8000, processing: 350, status: "ACTIVE" },
    { id: "REQ-002", companyId: "buyer-sofa", title: "Kain sofa premium grade A", material: "Katun-Polyester", composition: "Katun 60% / Polyester 40%", acceptedAlternatives: [], cottonMinPct: 55, cottonMaxPct: 65, minQty: 400, maxQty: 700, condition: "Grade A", city: "Jakarta", radius: 250, maxPrice: 6100, alternativePrice: 8500, processing: 1000, status: "ACTIVE" },
    { id: "REQ-003", companyId: "buyer-kreasi", title: "Kain isian dan lapisan furnitur", material: "Katun-Polyester", composition: "Katun 60% / Polyester 40%", acceptedAlternatives: ["Katun"], cottonMinPct: 40, cottonMaxPct: 80, minQty: 200, maxQty: 600, condition: "Baik / minor sort", city: "Semarang", radius: 500, maxPrice: 5500, alternativePrice: 7200, processing: 500, status: "ACTIVE" },
  ],
  listings: [], deals: [],
};

export const sampleListing = (variant: "A" | "B"): Listing => variant === "A" ? {
  id: `LST-${Date.now()}`, title: "Potongan kain katun-polyester", material: "Katun-Polyester",
  composition: "Katun 60% / Polyester 40%", quantity: 500, condition: "Baik / minor sort",
  city: "Cimahi", askingPrice: 5800, status: "NEEDS_REVIEW", source: "Laporan sampel A · data sintetis",
  confidence: 96, contamination: "Tidak dilaporkan",
  fieldConfidence: { material: 98, composition: 96, quantity: 99, condition: 93, city: 97, askingPrice: 85 },
} : {
  id: `LST-${Date.now()}`, title: "Potongan kain campuran grade C", material: "Katun-Polyester",
  composition: "Katun 60% / Polyester 40%", quantity: 500, condition: "Grade C",
  city: "Cimahi", askingPrice: 4800, status: "NEEDS_REVIEW", source: "Laporan sampel B · data sintetis",
  confidence: 72, contamination: "Perlu pemeriksaan fisik",
  fieldConfidence: { material: 88, composition: 74, quantity: 94, condition: 53, city: 86, askingPrice: 62 },
};

export const rupiah = (value: number) => `Rp${Math.round(value).toLocaleString("id-ID")}`;
export const number = (value: number) => Math.round(value).toLocaleString("id-ID");

export function logisticsRate(origin: string, destination: string) {
  if (origin === destination || (origin === "Cimahi" && destination === "Bandung")) return { rate: 250, label: "Cimahi → Bandung", distance: 25 };
  if (destination === "Jakarta") return { rate: 1000, label: `${origin} → Jakarta`, distance: 165 };
  if (destination === "Semarang") return { rate: 1800, label: `${origin} → Semarang`, distance: 390 };
  return { rate: 2000, label: `${origin} → ${destination}`, distance: 450 };
}

export function economics(listing: Listing, requirement: Requirement, unitPrice: number) {
  const quantity = Math.min(listing.quantity, requirement.maxQty);
  const route = logisticsRate(listing.city, requirement.city);
  const result = calculateEconomics({ quantityKg: quantity, unitPrice, logisticsRatePerKg: route.rate, logisticsMinCharge: 75000, processingCostPerKg: requirement.processing, comparableAlternativeUnitCost: requirement.alternativePrice });
  return { quantity, material: result.materialValue, logistics: result.logisticsCost, processing: result.processingCost, landed: result.buyerLandedCost, alternative: result.comparableAlternativeCost ?? 0, savings: result.buyerEstimatedSavings ?? 0, route };
}

export function matchListing(listing: Listing, requirement: Requirement) {
  const route = logisticsRate(listing.city, requirement.city);
  const normalizedMaterial = listing.material.trim().toLowerCase();
  const material = [requirement.material, ...(requirement.acceptedAlternatives ?? [])].some((value) => value.trim().toLowerCase() === normalizedMaterial);
  const cotton = cottonPercentage(listing.composition);
  const composition = cotton === null || requirement.cottonMinPct === undefined || requirement.cottonMaxPct === undefined || (cotton >= requirement.cottonMinPct && cotton <= requirement.cottonMaxPct);
  const volume = listing.quantity >= requirement.minQty;
  const distance = route.distance <= requirement.radius;
  const active = listing.status === "ACTIVE" && requirement.status === "ACTIVE";
  const quality = listing.condition === "Grade C" ? 8 : requirement.condition === "Grade A" ? 12 : 23;
  const economy = economics(listing, requirement, Math.max(5000, listing.askingPrice - 600));
  const dimensions = {
    material: material ? (cotton === null ? 23 : 30) : 0,
    quality: listing.contamination.toLowerCase().includes("perlu") ? Math.min(quality, 12) : quality,
    quantity: volume ? 15 : 0,
    economic: economy.savings > 0 ? 20 : 5,
    logistics: distance ? (route.distance < 100 ? 10 : 6) : 0,
  };
  const reasons = [
    !active && "Listing atau kebutuhan belum aktif",
    !material && "Jenis material tidak sesuai",
    !composition && `Komposisi katun ${cotton}% di luar rentang ${requirement.cottonMinPct}–${requirement.cottonMaxPct}%`,
    !volume && "Volume di bawah kebutuhan minimum",
    !distance && "Di luar radius pengiriman",
  ].filter(Boolean) as string[];
  const gaps = [cotton === null && "Komposisi katun belum terukur", listing.contamination.toLowerCase().includes("belum") && "Kontaminasi belum diuji", listing.contamination.toLowerCase().includes("perlu") && "Kontaminasi perlu diperiksa"].filter(Boolean) as string[];
  return { eligible: reasons.length === 0, score: Object.values(dimensions).reduce((a, b) => a + b, 0), dimensions, reasons, gaps, route };
}

export function cottonPercentage(composition: string): number | null {
  const afterName = composition.match(/(?:katun|cotton)\s*(\d{1,3})\s*%/i);
  const beforeName = composition.match(/(\d{1,3})\s*%\s*(?:katun|cotton)/i);
  const value = Number((afterName ?? beforeName)?.[1]);
  return Number.isFinite(value) && value >= 0 && value <= 100 && (afterName || beforeName) ? value : null;
}

export function negotiate(listing: Listing, requirement: Requirement, id: string): Deal {
  const match = matchListing(listing, requirement);
  const initial = listing.askingPrice;
  const counter = Math.max(5000, initial - 600);
  const cost = economics(listing, requirement, counter);
  const entries: AgentEntry[] = [
    { agent: "Producer Agent", text: `Mengajukan ${number(listing.quantity)} kg material dengan syarat inspeksi kualitas sebelum pengiriman.`, tool: "submit_offer", price: initial },
    { agent: "Buyer Agent", text: `Memeriksa spesifikasi dan estimasi biaya rute ${cost.route.label}.`, tool: "check_production_needs → calculate_buyer_total_cost" },
  ];
  if (!match.eligible || listing.condition === "Grade C" || (requirement.condition === "Grade A" && listing.condition !== "Grade A")) {
    entries.push({ agent: "Buyer Agent", text: "Kualitas belum memenuhi standar produksi. Sampel atau inspeksi diperlukan sebelum transaksi dapat dilanjutkan.", tool: "request_sample_or_inspection" });
    return { id, listingId: listing.id, requirementId: requirement.id, status: "FAILED", termsVersion: 0, approvedProducer: false, approvedBuyer: false, entries, reason: "Tidak lolos pemeriksaan kualitas atau hard filter." };
  }
  entries.push({ agent: "Buyer Agent", text: `Mengajukan harga balik setelah memperhitungkan ongkir ${rupiah(cost.logistics)} dan biaya proses ${rupiah(cost.processing)}.`, tool: "calculate_logistics_cost → submit_counter_offer", price: counter });
  if (counter > requirement.maxPrice || cost.savings <= 0) {
    entries.push({ agent: "System", text: "Negosiasi berhenti: total biaya melampaui alternatif atau batas pembelian.", tool: "close_negotiation" });
    return { id, listingId: listing.id, requirementId: requirement.id, status: "FAILED", termsVersion: 0, approvedProducer: false, approvedBuyer: false, entries, reason: "Total landed cost tidak ekonomis untuk Buyer." };
  }
  entries.push({ agent: "Producer Agent", text: "Menerima penawaran balik. Draft syarat siap ditinjau kedua perusahaan.", tool: "calculate_producer_benefit → generate_contract_draft", price: counter });
  return { id, listingId: listing.id, requirementId: requirement.id, status: "PENDING_APPROVAL", termsVersion: 1, agreedPrice: counter, approvedProducer: false, approvedBuyer: false, entries };
}

export function approveDeal(deal: Deal, role: Role): Deal {
  if (deal.status !== "PENDING_APPROVAL" || !deal.agreedPrice || deal.termsVersion < 1) return deal;
  const approvedProducer = deal.approvedProducer || role === "producer";
  const approvedBuyer = deal.approvedBuyer || role === "buyer";
  return { ...deal, approvedProducer, approvedBuyer, status: approvedProducer && approvedBuyer ? "EXECUTED" : "PENDING_APPROVAL" };
}

export function reviseDeal(deal: Deal, nextPrice: number): Deal {
  if (deal.status !== "PENDING_APPROVAL" || !Number.isFinite(nextPrice) || nextPrice <= 0) return deal;
  return {
    ...deal, termsVersion: deal.termsVersion + 1, agreedPrice: nextPrice,
    approvedProducer: false, approvedBuyer: false,
    entries: [...deal.entries, { agent: "System", text: "Syarat harga diperbarui. Approval versi sebelumnya otomatis dibatalkan.", tool: "revise_terms" }],
  };
}
