import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/server/auth";

export async function POST(request: NextRequest) {
  const { client, clear } = auth(request);
  await client?.auth.signOut({ scope: "local" }).catch(() => null);
  return clear(NextResponse.json({ ok: true }));
}
