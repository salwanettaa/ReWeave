import { NextResponse, type NextRequest } from "next/server";
import { activeDemoAccount } from "@/lib/server/demo-context";

export function GET(request: NextRequest) {
  return NextResponse.json(activeDemoAccount(request), { headers: { "Cache-Control": "private, no-store" } });
}

export function POST(_request: NextRequest) {
  if (_request.method !== "POST") return new NextResponse(null, { status: 405 });
  return NextResponse.json({ error: "Perusahaan ditentukan oleh admin." }, { status: 403, headers: { "Cache-Control": "no-store" } });
}
