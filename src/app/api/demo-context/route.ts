import { NextRequest, NextResponse } from "next/server";
import { activeDemoAccount, demoAccounts, demoCookie, isDemoAccountId } from "@/lib/server/demo-context";

export function GET(request: NextRequest) {
  return NextResponse.json(activeDemoAccount(request), { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const companyId: unknown = body?.companyId;
  if (typeof companyId !== "string" || !isDemoAccountId(companyId)) return NextResponse.json({ error: "Akun demo tidak dikenal." }, { status: 400 });
  const response = NextResponse.json({ id: companyId, ...demoAccounts[companyId] });
  response.cookies.set(demoCookie, companyId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
  return response;
}
