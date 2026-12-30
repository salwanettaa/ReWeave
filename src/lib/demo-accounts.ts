import type { Role } from "@/lib/demo";

export type DemoAccountId = "buyer-nusantara" | "buyer-sofa" | "buyer-kreasi" | "producer-maju";

export type DemoAccountProfile = {
  id: DemoAccountId;
  demoId: string;
  aliases?: string[];
  companyId: string;
  role: Role;
  name: string;
  city: string;
  initials: string;
  email: string;
  demoPassword: string;
  scenario: string;
};

export const DEMO_ACCOUNT_PASSWORD = "ReWeave2026!";

export const demoAccountProfiles: DemoAccountProfile[] = [
  {
    id: "buyer-nusantara",
    demoId: "demo-buyer-nusantara",
    companyId: "11111111-1111-4111-8111-111111111111",
    role: "buyer",
    name: "CV Furnitur Nusantara",
    city: "Bandung",
    initials: "FN",
    email: "nusantara@reweave.demo",
    demoPassword: DEMO_ACCOUNT_PASSWORD,
    scenario: "Skenario A · Deal Berhasil (Katun-Polyester Bandung)",
  },
  {
    id: "buyer-sofa",
    demoId: "demo-buyer-sofa",
    aliases: ["demo-buyer-sofanyaman"],
    companyId: "22222222-2222-4222-8222-222222222222",
    role: "buyer",
    name: "PT Sofa Nyaman Abadi",
    city: "Jakarta",
    initials: "SN",
    email: "sofanyaman@reweave.demo",
    demoPassword: DEMO_ACCOUNT_PASSWORD,
    scenario: "Skenario B · Syarat Grade A & Ongkir Tinggi",
  },
  {
    id: "buyer-kreasi",
    demoId: "demo-buyer-kreasi",
    aliases: ["demo-buyer-kreasitekstil"],
    companyId: "33333333-3333-4333-8333-333333333333",
    role: "buyer",
    name: "UD Kreasi Tekstil",
    city: "Semarang",
    initials: "KT",
    email: "kreasi@reweave.demo",
    demoPassword: DEMO_ACCOUNT_PASSWORD,
    scenario: "Pembanding Rute & Ongkir Antar Kota",
  },
  {
    id: "producer-maju",
    demoId: "demo-producer-maju",
    aliases: ["demo-producer-majujaya"],
    companyId: "44444444-4444-4444-8444-444444444444",
    role: "producer",
    name: "PT Tekstil Maju Jaya",
    city: "Cimahi",
    initials: "TM",
    email: "majujaya@reweave.demo",
    demoPassword: DEMO_ACCOUNT_PASSWORD,
    scenario: "Pemasok Limbah Tekstil (Upload & Negosiasi)",
  },
];

export function findDemoAccountProfile(id: string): DemoAccountProfile | undefined {
  return demoAccountProfiles.find((item) => item.id === id);
}
