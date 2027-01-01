import { NextResponse, type NextRequest } from "next/server";
import { accountFor, auth } from "@/lib/server/auth";

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const headers = new Headers(request.headers);
  headers.delete("x-rw-workspace");
  headers.delete("x-rw-user");
  if (["/login", "/auth/callback", "/api/auth/login", "/api/auth/logout", "/api/auth/session"].includes(path)) {
    return NextResponse.next({ request: { headers } });
  }
  const { client, finish } = auth(request);
  const user = client ? (await client.auth.getUser()).data.user : null;
  const account = accountFor(user);
  // The landing page is public; a signed-in visitor is still identified so its buttons lead to the workspace.
  if (path === "/welcome" && !account) return finish(NextResponse.next({ request: { headers } }));
  if (!account) {
    // First-time visitors to the bare domain see the landing page; deep links still go straight to sign-in.
    const target = path === "/" && !user ? "/welcome" : "/login";
    return finish(path.startsWith("/api/")
      ? NextResponse.json({ error: "Akses ditolak." }, { status: user ? 403 : 401 })
      : NextResponse.redirect(new URL(target, request.url)));
  }
  headers.set("x-rw-workspace", account.id);
  headers.set("x-rw-user", account.userId);
  return finish(NextResponse.next({ request: { headers } }));
}

export const config = { matcher: ["/", "/welcome", "/login", "/auth/:path*", "/api/:path*", "/requirements/:path*", "/listings/:path*", "/deals/:path*"] };
