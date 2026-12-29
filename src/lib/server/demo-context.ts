import type { NextRequest } from "next/server";

export const demoCookie = "reweave_demo_company";

export const demoAccounts = {
  "buyer-nusantara": { companyId: "11111111-1111-4111-8111-111111111111", role: "buyer" as const },
  "buyer-sofa": { companyId: "22222222-2222-4222-8222-222222222222", role: "buyer" as const },
  "buyer-kreasi": { companyId: "33333333-3333-4333-8333-333333333333", role: "buyer" as const },
  "producer-maju": { companyId: "44444444-4444-4444-8444-444444444444", role: "producer" as const },
};

export type DemoAccountId = keyof typeof demoAccounts;

export function isDemoAccountId(value: string): value is DemoAccountId { return Object.hasOwn(demoAccounts, value); }

export function activeDemoAccount(request: NextRequest) {
  const value = request.cookies.get(demoCookie)?.value ?? "buyer-nusantara";
  const id = isDemoAccountId(value) ? value : "buyer-nusantara";
  return { id, ...demoAccounts[id] };
}
