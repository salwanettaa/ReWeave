import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions, verifyDemoCredentials } from "@/lib/server/auth";
import { demoCookie } from "@/lib/server/demo-context";

const loginSchema = z.object({
  identifier: z.string().trim().min(1),
  password: z.string().min(1),
});

export async function POST(request: NextRequest) {
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Email/ID akun dan password wajib diisi." }, { status: 400 });
  }

  const account = verifyDemoCredentials(parsed.data.identifier, parsed.data.password);
  if (!account) {
    return NextResponse.json({ error: "Email/ID akun demo atau password salah." }, { status: 401 });
  }

  const token = createSessionToken(account.id);
  const response = NextResponse.json(
    {
      authenticated: true,
      account: {
        id: account.id,
        companyId: account.companyId,
        role: account.role,
        name: account.name,
        city: account.city,
        email: account.email,
      },
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );

  const options = sessionCookieOptions();
  response.cookies.set(SESSION_COOKIE, token, options);
  response.cookies.set(demoCookie, account.id, options);
  return response;
}
