import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { accountFor, auth, unavailable } from "@/lib/server/auth";

const credentials = z.object({ identifier: z.email().trim(), password: z.string().min(1) });

export async function POST(request: NextRequest) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return new NextResponse(null, { status: 415 });
  const input = credentials.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Masukkan email dan password." }, { status: 400 });
  const { client, finish, clear } = auth(request);
  if (!client) return unavailable();
  const { data, error } = await client.auth.signInWithPassword({ email: input.data.identifier, password: input.data.password });
  if (error) return NextResponse.json({ error: "Email atau password salah." }, { status: 401 });
  const account = accountFor(data.user);
  if (!account) {
    await client.auth.signOut({ scope: "local" });
    return clear(NextResponse.json({ error: "Hubungi admin untuk akses perusahaan." }, { status: 403 }));
  }
  return finish(NextResponse.json({ authenticated: true, account }));
}
