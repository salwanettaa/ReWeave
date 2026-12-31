import { NextRequest, NextResponse } from "next/server";
import { auth, accountFor } from "@/lib/server/auth";

export async function GET(request: NextRequest) {
  const { client, finish, clear } = auth(request);
  const code = request.nextUrl.searchParams.get("code");
  const failed = NextResponse.redirect(new URL("/login?error=callback", request.url));
  if (!client || !code) return finish(failed);
  const { data, error } = await client.auth.exchangeCodeForSession(code);
  if (error) return finish(failed);
  if (!accountFor(data.user)) {
    await client.auth.signOut({ scope: "local" });
    return clear(failed);
  }
  return finish(NextResponse.redirect(new URL("/", request.url)));
}
