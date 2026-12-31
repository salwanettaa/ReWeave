import type { NextRequest } from "next/server";


export const demoAccounts = {
  "buyer-nusantara": { companyId: "11111111-1111-4111-8111-111111111111", role: "buyer" as const },
  "buyer-sofa": { companyId: "22222222-2222-4222-8222-222222222222", role: "buyer" as const },
  "buyer-kreasi": { companyId: "33333333-3333-4333-8333-333333333333", role: "buyer" as const },
  "producer-maju": { companyId: "44444444-4444-4444-8444-444444444444", role: "producer" as const },
};

export type DemoAccountId = keyof typeof demoAccounts;

export function isDemoAccountId(value: string): value is DemoAccountId {
  return Object.hasOwn(demoAccounts, value);
}

export function activeDemoAccount(request: NextRequest) {
  const id = request.headers.get("x-rw-workspace");
  if (!id || !isDemoAccountId(id)) throw new Error("Workspace tidak terverifikasi.");
  return { id, ...demoAccounts[id] };
}
