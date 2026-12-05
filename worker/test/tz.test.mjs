import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const IS_CHILD = process.env.WORKER_TEST_CHILD === "1";

// Dump mode: print the rendered fixtures so the parent can compare zones.
if (IS_CHILD && process.argv[2] === "--dump") {
  const { articleView, pages, profileView } = await import("./helpers.mjs");
  process.stdout.write(
    JSON.stringify([
      pages.renderArticle(articleView()),
      pages.renderWriter(profileView(5)),
      pages.renderPublication(profileView(60)),
    ]),
  );
  process.exit(0);
}

test("T13: the whole suite passes, and pages are byte-identical, under TZ=UTC and TZ=Pacific/Kiritimati", { skip: IS_CHILD }, () => {
  const files = readdirSync(here)
    .filter((f) => f.endsWith(".test.mjs") && f !== "tz.test.mjs")
    .map((f) => join(here, f));
  const dumps = [];
  for (const tz of ["UTC", "Pacific/Kiritimati"]) {
    const env = { ...process.env, TZ: tz, WORKER_TEST_CHILD: "1" };
    const suite = spawnSync(process.execPath, ["--test", ...files], { env, encoding: "utf8" });
    assert.equal(suite.status, 0, `suite under TZ=${tz} failed:\n${suite.stdout}\n${suite.stderr}`);
    const dump = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "--dump"], {
      env, encoding: "utf8", maxBuffer: 1 << 26,
    });
    assert.equal(dump.status, 0, dump.stderr);
    dumps.push(dump.stdout);
  }
  assert.equal(dumps[0], dumps[1]);
  assert.ok(dumps[0].includes("2024-12-05"));
});
