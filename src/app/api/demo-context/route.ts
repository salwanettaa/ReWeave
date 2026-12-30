import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/server/auth";
import { activeDemoAccount, demoAccounts, demoCookie, isDemoAccountId } from "@/lib/server/demo-context";

export function GET(request: NextRequest) {
  return NextResponse.json(activeDemoAccount(request), { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const companyId: unknown = body?.companyId;
  if (typeof companyId !== "string" || !isDemoAccountId(companyId)) {
    return NextResponse.json({ error: "Akun perusahaan tidak dikenal." }, { status: 400 });
  }
  const response = NextResponse.json({ id: companyId, ...demoAccounts[companyId] });
  const options = sessionCookieOptions();
  response.cookies.set(demoCookie, companyId, options);
  response.cookies.set(SESSION_COOKIE, createSessionToken(companyId), options);
  return response;
}
