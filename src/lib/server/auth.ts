import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { demoAccounts, isDemoAccountId } from "./demo-context";

export function accountFor(user: User | null) {
  const id = user?.app_metadata.reweave_workspace;
  if (!user?.email || !user.email_confirmed_at || typeof id !== "string" || !isDemoAccountId(id)) return null;
  return { id, ...demoAccounts[id], userId: user.id, email: user.email };
}

export function auth(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const pending: { name: string; value: string; options: CookieOptions }[] = [];
  const client = url && key ? createServerClient(url, key, {
    cookieOptions: { name: "rw-auth" },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(changes) {
        for (const change of changes) {
          request.cookies.set(change.name, change.value);
          pending.push(change);
        }
      },
    },
  }) : null;

  function finish(response: NextResponse) {
    response.headers.set("Cache-Control", "private, no-store");
    for (const { name, value, options } of pending) {
      response.cookies.set(name, value, { ...options, httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
    }
    return response;
  }

  function clear(response: NextResponse) {
    finish(response);
    for (const { name } of request.cookies.getAll()) {
      if (/^rw-auth(?:-code-verifier)?(?:\.\d+)?$/.test(name)) response.cookies.delete(name);
    }
    response.cookies.delete("reweave_session");
    response.cookies.delete("reweave_demo_company");
    return response;
  }
  return { client, finish, clear };
}

export function unavailable() {
  return NextResponse.json({ error: "Layanan login belum tersedia." }, { status: 503 });
}
