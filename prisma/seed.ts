import { CompanyRole, MaterialCondition, PrismaClient, UserRole } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required to seed PostgreSQL.");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const companyIds = {
  nusantara: "11111111-1111-4111-8111-111111111111",
  sofa: "22222222-2222-4222-8222-222222222222",
  kreasi: "33333333-3333-4333-8333-333333333333",
  maju: "44444444-4444-4444-8444-444444444444",
};

const companies = [
  { id: companyIds.nusantara, name: "CV Furnitur Nusantara", industry: "Furniture & Upholstery", roles: [CompanyRole.BUYER], city: "Bandung", address: "Alamat demo, Bandung" },
  { id: companyIds.sofa, name: "PT Sofa Nyaman Abadi", industry: "Furniture & Upholstery", roles: [CompanyRole.BUYER], city: "Jakarta", address: "Alamat demo, Jakarta" },
  { id: companyIds.kreasi, name: "UD Kreasi Tekstil", industry: "Furniture & Upholstery", roles: [CompanyRole.BUYER], city: "Semarang", address: "Alamat demo, Semarang" },
  { id: companyIds.maju, name: "PT Tekstil Maju Jaya", industry: "Textile Manufacturing", roles: [CompanyRole.PRODUCER], city: "Cimahi", address: "Alamat demo, Cimahi" },
];

async function seed() {
  for (const company of companies) {
    await db.company.upsert({ where: { id: company.id }, update: company, create: company });
  }

  for (const [key, companyId, role] of [
    ["demo-buyer-nusantara", companyIds.nusantara, UserRole.BUYER_MANAGER],
    ["demo-buyer-sofa", companyIds.sofa, UserRole.BUYER_MANAGER],
    ["demo-buyer-kreasi", companyIds.kreasi, UserRole.BUYER_MANAGER],
    ["demo-producer-maju", companyIds.maju, UserRole.PRODUCER_OPS],
  ] as const) {
    await db.user.upsert({ where: { demoId: key }, update: { companyId, role }, create: { demoId: key, companyId, role, name: `Pengguna ${key}`, permissions: ["DEMO"] } });
  }

  const requirements = [
    { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", buyerCompanyId: companyIds.nusantara, title: "Kain pelapis sofa & upholstery", targetMaterial: "Katun-Polyester", acceptedAlternatives: ["Katun"], compositionMinPct: 50, compositionMaxPct: 70, acceptableCondition: MaterialCondition.GRADE_B_MINOR_DEFECT, minQty: 300, maxQty: 800, maxPricePrivate: 6500, destinationCity: "Bandung", deliveryRadiusKm: 120, processingCapability: "Sortir ringan", processingCostPerKg: 350, comparableAlternativeUnitCost: 8000 },
    { id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", buyerCompanyId: companyIds.sofa, title: "Kain sofa premium grade A", targetMaterial: "Katun-Polyester", acceptedAlternatives: [], compositionMinPct: 55, compositionMaxPct: 65, acceptableCondition: MaterialCondition.GRADE_A_NEW_OFFCUT, minQty: 400, maxQty: 700, maxPricePrivate: 6100, destinationCity: "Jakarta", deliveryRadiusKm: 250, processingCapability: "Inspeksi grade A", processingCostPerKg: 1000, comparableAlternativeUnitCost: 8500 },
    { id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", buyerCompanyId: companyIds.kreasi, title: "Kain isian dan lapisan furnitur", targetMaterial: "Katun-Polyester", acceptedAlternatives: ["Katun"], compositionMinPct: 40, compositionMaxPct: 80, acceptableCondition: MaterialCondition.GRADE_B_MINOR_DEFECT, minQty: 200, maxQty: 600, maxPricePrivate: 5500, destinationCity: "Semarang", deliveryRadiusKm: 500, processingCapability: "Sortir dan potong ulang", processingCostPerKg: 500, comparableAlternativeUnitCost: 7200 },
  ];
  for (const requirement of requirements) {
    await db.materialRequirement.upsert({ where: { id: requirement.id }, update: requirement, create: requirement });
  }

  for (const route of [
    { originCity: "Cimahi", destinationCity: "Bandung", distanceKm: 25, ratePerKg: 250, minCharge: 75000, estimatedLeadDays: 1 },
    { originCity: "Cimahi", destinationCity: "Jakarta", distanceKm: 165, ratePerKg: 1000, minCharge: 200000, estimatedLeadDays: 2 },
    { originCity: "Cimahi", destinationCity: "Semarang", distanceKm: 390, ratePerKg: 1800, minCharge: 300000, estimatedLeadDays: 3 },
  ]) {
    const tariffVersion = "SYNTH-2026-Q4-V1";
    await db.logisticsTariff.upsert({ where: { tariffVersion_originCity_destinationCity: { tariffVersion, originCity: route.originCity, destinationCity: route.destinationCity } }, update: route, create: { ...route, tariffVersion } });
  }
}

seed().then(() => console.log("Synthetic ReWeave seed complete.")).catch((error) => { console.error(error); process.exitCode = 1; }).finally(async () => db.$disconnect());
