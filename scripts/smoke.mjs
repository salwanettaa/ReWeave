import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

export async function checkProductionServer(baseUrl) {
  const root = await fetch(baseUrl, { redirect: "manual" });
  assert.equal(root.status, 307);
  // Signed-out visitors to the bare domain land on the public landing page; deep links go to sign-in.
  assert.equal(new URL(root.headers.get("location"), baseUrl).pathname, "/welcome");
  const landing = await fetch(new URL("/welcome", baseUrl));
  assert.equal(landing.status, 200, "landing page should respond with HTTP 200");
  assert.match(await landing.text(), /bahan baku/);
  const deep = await fetch(new URL("/deals", baseUrl), { redirect: "manual" });
  assert.equal(new URL(deep.headers.get("location"), baseUrl).pathname, "/login");
  const home = await fetch(new URL("/login", baseUrl));
  assert.equal(home.status, 200, "homepage should respond with HTTP 200");
  assert.match(home.headers.get("content-type") ?? "", /text\/html/);
  const html = await home.text();
  assert.match(html, /<title>ReWeave/);
  assert.match(html, /(?:Masuk ke workspace|Memuat data workspace\.\.\.)/);

  const assetPath = html.match(/(?:src|href)="(\/_next\/static\/[^"?]+(?:\?[^\"]*)?)"/)?.[1];
  assert.ok(assetPath, "production homepage should reference a built static asset");
  const asset = await fetch(new URL(assetPath, baseUrl));
  assert.equal(asset.status, 200, "built static asset should respond with HTTP 200");
  assert.ok((await asset.arrayBuffer()).byteLength > 0);

  const missing = await fetch(new URL("/__ci_missing_page__", baseUrl), { redirect: "manual" });
  assert.equal(missing.status, 404, "unknown route should respond with HTTP 404");

  const demo = await fetch(new URL("/api/demo-context", baseUrl));
  assert.equal(demo.status, 401);
}

export async function smoke() {
  const port = Number(process.env.SMOKE_PORT ?? 3100);
  const baseUrl = `http://127.0.0.1:${port}`;
  const next = path.resolve("node_modules/next/dist/bin/next");
  const child = spawn(process.execPath, [next, "start", "--hostname", "127.0.0.1", "--port", String(port)], {
    stdio: "ignore",
    env: { ...process.env, NODE_ENV: "production" },
  });
  try {
    let ready = false;
    for (let attempt = 0; attempt < 60; attempt++) {
      if (child.exitCode !== null) throw new Error("Production server exited before becoming ready.");
      try {
        const response = await fetch(baseUrl);
        ready = response.status === 200;
        if (ready) break;
      } catch { /* server is starting */ }
      await delay(500);
    }
    if (!ready) throw new Error("Production server did not become ready within 30 seconds.");
    await checkProductionServer(baseUrl);
    console.log("Production HTTP smoke checks passed: homepage, static asset, 404.");
  } finally {
    if (child.exitCode === null) {
      const exited = once(child, "exit").catch(() => {});
      child.kill();
      await Promise.race([exited, delay(3000)]);
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await smoke();
}
