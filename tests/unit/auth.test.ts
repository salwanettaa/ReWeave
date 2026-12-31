import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { POST as login } from "../../src/app/api/auth/login/route";
import { POST as logout } from "../../src/app/api/auth/logout/route";
import { GET as session } from "../../src/app/api/auth/session/route";
import { GET as callback } from "../../src/app/auth/callback/route";
import { proxy } from "../../src/proxy";

const request = (path: string) => new NextRequest("http://localhost" + path, {
  headers: { cookie: "reweave_demo_company=buyer-sofa; reweave_session=legacy", "x-rw-workspace": "producer-maju" },
});

test("legacy cookies and forged headers cannot authorize a workspace", async () => {
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  assert.equal((await proxy(request("/api/workspace"))).status, 401);
  assert.equal((await proxy(request("/deals"))).headers.get("location"), "http://localhost/login");
  assert.deepEqual(await (await session(request("/"))).json(), { authenticated: false, account: null });
  assert.equal((await callback(request("/auth/callback?next=https://example.org"))).headers.get("location"), "http://localhost/login?error=callback");
  assert.equal((await logout(request("/"))).cookies.get("reweave_session")?.value, "");
});

test("Supabase password login and session use admin metadata only", async t => {
  const credentials = () => new NextRequest("http://localhost/api/auth/login", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: "person@example.org", password: "fixture" }),
  });
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  assert.equal((await login(credentials())).status, 503);
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://mock.invalid";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "fixture";
  const user = { id: "individual", email: "person@example.org", email_confirmed_at: "2026-01-01",
    app_metadata: { reweave_workspace: "buyer-sofa" }, user_metadata: { reweave_workspace: "producer-maju" } };
  t.mock.method(globalThis, "fetch", async (url: string) => {
    if (String(url).includes("/user")) return Response.json(user);
    if (String(url).includes("/logout")) return new Response(null, { status: 204 });
    return Response.json({ user, access_token: "fixture", refresh_token: "fixture", expires_in: 3600, token_type: "bearer" });
  });
  const response = await login(credentials());
  assert.equal(response.status, 200);
  const cookie = response.cookies.get("rw-auth");
  assert.ok(cookie?.httpOnly);
  const authenticated = () => new NextRequest("http://localhost/api/workspace", {
    headers: { cookie: "rw-auth=" + cookie.value, "x-rw-workspace": "producer-maju" },
  });
  assert.equal((await (await session(authenticated())).json()).account.userId, user.id);
  assert.equal((await proxy(authenticated())).headers.get("x-middleware-request-x-rw-workspace"), "buyer-sofa");
  user.app_metadata.reweave_workspace = "unknown";
  assert.equal((await proxy(authenticated())).status, 403);
  assert.equal((await login(credentials())).status, 403);
  assert.equal((await logout(authenticated())).cookies.get("rw-auth")?.value, "");
});
