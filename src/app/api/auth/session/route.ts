import { NextRequest, NextResponse } from "next/server";
import { findDemoAccountProfile } from "@/lib/demo-accounts";
import { resolveAuthenticatedAccountId } from "@/lib/server/demo-context";

export function GET(request: NextRequest) {
  const id = resolveAuthenticatedAccountId(request);
  const profile = id ? findDemoAccountProfile(id) : undefined;
  return NextResponse.json(
    {
      authenticated: Boolean(profile),
      account: profile
        ? {
            id: profile.id,
            companyId: profile.companyId,
            role: profile.role,
            name: profile.name,
            city: profile.city,
            email: profile.email,
          }
        : null,
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
