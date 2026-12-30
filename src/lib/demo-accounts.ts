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
    aliases: ["nusantara@reweave.demo"],
    companyId: "11111111-1111-4111-8111-111111111111",
    role: "buyer",
    name: "CV Furnitur Nusantara",
    city: "Bandung",
    initials: "FN",
    email: "nusantara@reweave.example",
    demoPassword: DEMO_ACCOUNT_PASSWORD,
    scenario: "Katun-Polyester Bandung · Target Efisiensi Biaya",
  },
  {
    id: "buyer-sofa",
    demoId: "demo-buyer-sofa",
    aliases: ["demo-buyer-sofanyaman", "sofanyaman@reweave.demo"],
    companyId: "22222222-2222-4222-8222-222222222222",
    role: "buyer",
    name: "PT Sofa Nyaman Abadi",
    city: "Jakarta",
    initials: "SN",
    email: "sofanyaman@reweave.example",
    demoPassword: DEMO_ACCOUNT_PASSWORD,
    scenario: "Standar Ketat Grade A · Pengiriman Jakarta",
  },
  {
    id: "buyer-kreasi",
    demoId: "demo-buyer-kreasi",
    aliases: ["demo-buyer-kreasitekstil", "kreasi@reweave.demo"],
    companyId: "33333333-3333-4333-8333-333333333333",
    role: "buyer",
    name: "UD Kreasi Tekstil",
    city: "Semarang",
    initials: "KT",
    email: "kreasi@reweave.example",
    demoPassword: DEMO_ACCOUNT_PASSWORD,
    scenario: "Rute Antar Kota Semarang · Pembanding Logistik",
  },
  {
    id: "producer-maju",
    demoId: "demo-producer-maju",
    aliases: ["demo-producer-majujaya", "majujaya@reweave.demo"],
    companyId: "44444444-4444-4444-8444-444444444444",
    role: "producer",
    name: "PT Tekstil Maju Jaya",
    city: "Cimahi",
    initials: "TM",
    email: "majujaya@reweave.example",
    demoPassword: DEMO_ACCOUNT_PASSWORD,
    scenario: "Pabrik Tekstil Pemasok Sisa Material",
  },
];

export function findDemoAccountProfile(id: string): DemoAccountProfile | undefined {
  return demoAccountProfiles.find((item) => item.id === id);
}
