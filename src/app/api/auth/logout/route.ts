import { NextResponse } from "next/server";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/server/auth";
import { demoCookie } from "@/lib/server/demo-context";

export async function POST() {
  const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "private, no-store" } });
  const cleared = sessionCookieOptions(0);
  response.cookies.set(SESSION_COOKIE, "", cleared);
  response.cookies.set(demoCookie, "", cleared);
  return response;
}
