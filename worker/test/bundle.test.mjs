import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { root, BROWSER } from "./helpers.mjs";

const bundle = join(root, "dist-worker/nuance-worker.js");

test("T14/B12: the built bundle is one ESM file with only a default export, and passes a browser request through", async () => {
  // Always build, so the test checks the current sources.
  const built = spawnSync("npm", ["run", "build:worker"], { cwd: root, encoding: "utf8" });
  assert.equal(built.status, 0, built.stdout + built.stderr);
  assert.ok(existsSync(bundle));

  const src = readFileSync(bundle, "utf8");
  assert.ok(!/node:/.test(src), "no node: imports");
  assert.ok(!/\bimport\s*\(/.test(src), "no dynamic import");
  assert.ok(!/^\s*import[\s{]/m.test(src), "no static imports");
  assert.ok(gzipSync(src).length < 1_000_000, "under 1 MB gzip");
  assert.match(src, /export\s*\{[^}]*\bas default\s*\}\s*;?\s*$/, "ends with a lone default export");

  const mod = await import(pathToFileURL(bundle).href);
  assert.deepEqual(Object.keys(mod), ["default"]);
  assert.equal(typeof mod.default.fetch, "function");

  const realFetch = globalThis.fetch;
  const seen = [];
  globalThis.fetch = async (r) => {
    seen.push(r);
    return new Response("<html>app</html>", { status: 200 });
  };
  try {
    const res = await mod.default.fetch(
      new Request("https://nuance.xyz/", { headers: { "user-agent": BROWSER } }),
      {},
      { waitUntil() {} },
    );
    assert.equal(await res.text(), "<html>app</html>");
    assert.equal(seen.length, 1);
    assert.equal(seen[0].url, "https://exwqn-uaaaa-aaaaf-qaeaa-cai.icp0.io/");
    assert.equal(seen[0].redirect, "manual");

    // ORIGIN from the environment wins.
    await mod.default.fetch(
      new Request("https://nuance.xyz/a?b=1", { headers: { "user-agent": BROWSER } }),
      { ORIGIN: "https://other.test/" },
      {},
    );
    assert.equal(seen[1].url, "https://other.test/a?b=1");
  } finally {
    globalThis.fetch = realFetch;
  }
});
