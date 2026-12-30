import assert from "node:assert/strict";
import test from "node:test";
import { NextRequest } from "next/server";
import { POST as login } from "../../src/app/api/auth/login/route";
import { POST as logout } from "../../src/app/api/auth/logout/route";
import { GET as session } from "../../src/app/api/auth/session/route";
import { POST as switchDemo } from "../../src/app/api/demo-context/route";
import { DEMO_ACCOUNT_PASSWORD } from "../../src/lib/demo-accounts";
import {
  createSessionToken,
  SESSION_COOKIE,
  verifyDemoCredentials,
  verifySessionToken,
} from "../../src/lib/server/auth";
import { demoCookie } from "../../src/lib/server/demo-context";

test("verifyDemoCredentials accepts email, demoId, and alias with valid password only", () => {
  assert.equal(verifyDemoCredentials("nusantara@reweave.example", DEMO_ACCOUNT_PASSWORD)?.id, "buyer-nusantara");
  assert.equal(verifyDemoCredentials("nusantara@reweave.demo", DEMO_ACCOUNT_PASSWORD)?.id, "buyer-nusantara");
  assert.equal(verifyDemoCredentials("demo-producer-majujaya", DEMO_ACCOUNT_PASSWORD)?.id, "producer-maju");
  assert.equal(verifyDemoCredentials("demo-buyer-sofanyaman", DEMO_ACCOUNT_PASSWORD)?.id, "buyer-sofa");
  assert.equal(verifyDemoCredentials("nusantara@reweave.example", "wrong-password"), null);
  assert.equal(verifyDemoCredentials("unknown@reweave.example", DEMO_ACCOUNT_PASSWORD), null);
});

test("signed session tokens reject tampering and expiration", () => {
  const now = 1_700_000_000_000;
  const token = createSessionToken("producer-maju", now);
  assert.equal(verifySessionToken(token, now + 1_000), "producer-maju");
  const tampered = token.slice(0, -1) + (token.endsWith("a") ? "b" : "a");
  assert.equal(verifySessionToken(tampered, now + 1_000), null);
  assert.equal(verifySessionToken(token, now + 8 * 24 * 60 * 60 * 1000), null);
  assert.equal(verifySessionToken("malformed"), null);
});

test("auth login, session, demo switch, and logout routes manage cookies securely", async () => {
  const anon = await session(new NextRequest("http://localhost/api/auth/session"));
  assert.equal(anon.status, 200);
  assert.deepEqual(await anon.json(), { authenticated: false, account: null });

  const invalid = await login(
    new NextRequest("http://localhost/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier: "majujaya@reweave.demo", password: "salah" }),
    })
  );
  assert.equal(invalid.status, 401);

  const okLogin = await login(
    new NextRequest("http://localhost/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier: "majujaya@reweave.demo", password: DEMO_ACCOUNT_PASSWORD }),
    })
  );
  assert.equal(okLogin.status, 200);
  const loginBody = await okLogin.json();
  assert.equal(loginBody.authenticated, true);
  assert.equal(loginBody.account.id, "producer-maju");
  assert.equal(loginBody.account.role, "producer");

  const sessionCookieVal = okLogin.cookies.get(SESSION_COOKIE)?.value;
  assert.ok(sessionCookieVal);
  assert.equal(okLogin.cookies.get(demoCookie)?.value, "producer-maju");

  const authed = await session(
    new NextRequest("http://localhost/api/auth/session", {
      headers: { cookie: `${SESSION_COOKIE}=${sessionCookieVal}` },
    })
  );
  assert.equal(authed.status, 200);
  const authedBody = await authed.json();
  assert.equal(authedBody.authenticated, true);
  assert.equal(authedBody.account.id, "producer-maju");

  const switched = await switchDemo(
    new NextRequest("http://localhost/api/demo-context", {
      method: "POST",
      body: JSON.stringify({ companyId: "buyer-nusantara" }),
    })
  );
  assert.equal(switched.status, 200);
  assert.equal(switched.headers.get("set-cookie")?.split(";")[0], `${demoCookie}=buyer-nusantara`);

  const loggedOut = await logout();
  assert.equal(loggedOut.status, 200);
  assert.equal(loggedOut.cookies.get(SESSION_COOKIE)?.value, "");
  assert.equal(loggedOut.cookies.get(demoCookie)?.value, "");
});
