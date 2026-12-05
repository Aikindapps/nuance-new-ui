// Offline checks for the sitemap builder (npm run check:snapshot, NIC-1162).
// Stand-in records only: no network, no dist/. node:assert only.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../..");
const { buildSitemaps } = (
  await runnerImport(join(here, "sitemap.ts"), { configFile: false, root })
).module;

const fixture = [
  { url: "/alice/1-b1/hello-world", handle: "alice", creatorHandle: "alice", isPublication: false, modified: "1733356800000" },
  { url: "/alice/2-b1/tom-&-jerry", handle: "alice", creatorHandle: "alice", isPublication: false, modified: "1733443261000" },
  { url: "/Bob/3-b2/thomas-tüchel-returns", handle: "Bob", creatorHandle: "Bob", isPublication: false, modified: "" },
  { url: "/pubone/4-b2/pub-post", handle: "PubOne", creatorHandle: "@Carol", isPublication: true, modified: "1735689599000" },
  { url: "/bob/5-b2/garbage", handle: "bob", creatorHandle: "bob", isPublication: false, modified: "abc" },
  { url: "/bob/6-b2/zero", handle: "bob", creatorHandle: "bob", isPublication: false, modified: "0" },
  { url: "", handle: "dave", creatorHandle: "dave", isPublication: false, modified: "1733356800000" },
  { url: "/alice/1-b1/hello-world", handle: "alice", creatorHandle: "alice", isPublication: false, modified: "1700000000000" },
  { url: "https://nuance.xyz/alice/7-b1/absolute", handle: "alice", creatorHandle: "alice", isPublication: false, modified: "1733400000000" },
];

// Child mode: print the output as JSON so the parent can compare time zones.
if (process.argv[2] === "--dump") {
  process.stdout.write(JSON.stringify(buildSitemaps(fixture)));
  process.exit(0);
}

const HEAD = '<?xml version="1.0" encoding="UTF-8"?>\n';
const NS = "http://www.sitemaps.org/schemas/sitemap/0.9";
const url = (loc, lastmod) =>
  `  <url>\n    <loc>${loc}</loc>\n` + (lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : "") + "  </url>\n";
const byName = (files) => Object.fromEntries(files.map((f) => [f.file, f.xml]));

const files = buildSitemaps(fixture);
const out = byName(files);

// Index: exact bytes, children in order, no lastmod.
assert.equal(
  out["sitemap.xml"],
  HEAD +
    `<sitemapindex xmlns="${NS}">\n` +
    "  <sitemap>\n    <loc>https://nuance.xyz/sitemap-articles-1.xml</loc>\n  </sitemap>\n" +
    "  <sitemap>\n    <loc>https://nuance.xyz/sitemap-writers.xml</loc>\n  </sitemap>\n" +
    "  <sitemap>\n    <loc>https://nuance.xyz/sitemap-publications.xml</loc>\n  </sitemap>\n" +
    "</sitemapindex>\n",
  "sitemap.xml bytes",
);
assert.deepEqual(files.map((f) => f.file), [
  "sitemap.xml",
  "sitemap-articles-1.xml",
  "sitemap-writers.xml",
  "sitemap-publications.xml",
]);

// Articles child: exact bytes. Covers sorting by code unit (capital B first),
// dedupe by loc (newest lastmod kept, empty url skipped), percent-encoding of
// "ü", "&" escaped, absolute nuance.xyz url reduced to its path, and no
// lastmod for empty / garbage / zero modified.
assert.equal(
  out["sitemap-articles-1.xml"],
  HEAD +
    `<urlset xmlns="${NS}">\n` +
    url("https://nuance.xyz/Bob/3-b2/thomas-t%C3%BCchel-returns") +
    url("https://nuance.xyz/alice/1-b1/hello-world", "2024-12-05T00:00:00Z") +
    url("https://nuance.xyz/alice/2-b1/tom-&amp;-jerry", "2024-12-06T00:01:01Z") +
    url("https://nuance.xyz/alice/7-b1/absolute", "2024-12-05T12:00:00Z") +
    url("https://nuance.xyz/bob/5-b2/garbage") +
    url("https://nuance.xyz/bob/6-b2/zero") +
    url("https://nuance.xyz/pubone/4-b2/pub-post", "2024-12-31T23:59:59Z") +
    "</urlset>\n",
  "articles file bytes",
);
assert.ok(out["sitemap-articles-1.xml"].includes("t%C3%BCchel"), "non-ASCII url is percent-encoded");
assert.ok(!out["sitemap-articles-1.xml"].includes("ü"), "no raw non-ASCII in the output");
assert.ok(out["sitemap-articles-1.xml"].includes("tom-&amp;-jerry"), "& is escaped");
assert.ok(!/&[^a]/.test(out["sitemap-articles-1.xml"]), "no bare &");

// Writers: a publication post credits creatorHandle (lowercased, "@" stripped);
// lastmod is the writer's newest article; bob has none.
assert.equal(
  out["sitemap-writers.xml"],
  HEAD +
    `<urlset xmlns="${NS}">\n` +
    url("https://nuance.xyz/alice", "2024-12-06T00:01:01Z") +
    url("https://nuance.xyz/bob") +
    url("https://nuance.xyz/carol", "2024-12-31T23:59:59Z") +
    "</urlset>\n",
  "writers file bytes",
);
assert.ok(!out["sitemap-writers.xml"].includes("/pubone"), "publication handle is not a writer");

// Publications: the publication post lists /publication/<handle>.
assert.equal(
  out["sitemap-publications.xml"],
  HEAD +
    `<urlset xmlns="${NS}">\n` +
    url("https://nuance.xyz/publication/pubone", "2024-12-31T23:59:59Z") +
    "</urlset>\n",
  "publications file bytes",
);

// Deterministic: any input order gives identical bytes.
const reversed = buildSitemaps([...fixture].reverse());
assert.deepEqual(reversed, files, "reversed input");
const rotated = buildSitemaps([...fixture.slice(4), ...fixture.slice(0, 4)]);
assert.deepEqual(rotated, files, "rotated input");

// 45,001 articles split 45,000 + 1; the index lists both.
const many = Array.from({ length: 45001 }, (_, i) => ({
  url: `/w/${String(i).padStart(6, "0")}-b/post`,
  handle: "w",
  creatorHandle: "w",
  isPublication: false,
  modified: "1733356800000",
}));
const split = byName(buildSitemaps(many));
const count = (xml) => xml.split("<url>").length - 1;
assert.equal(count(split["sitemap-articles-1.xml"]), 45000, "first file full");
assert.equal(count(split["sitemap-articles-2.xml"]), 1, "second file holds the rest");
assert.equal(split["sitemap-articles-3.xml"], undefined, "no third file");
assert.ok(split["sitemap.xml"].includes("https://nuance.xyz/sitemap-articles-2.xml"));
assert.equal(count(byName(buildSitemaps(many.slice(0, 45000)))["sitemap-articles-1.xml"]), 45000);
assert.equal(byName(buildSitemaps(many.slice(0, 45000)))["sitemap-articles-2.xml"], undefined, "exactly 45,000 stays in one file");

// No article to list -> throws (nothing, or only records without a url).
assert.throws(() => buildSitemaps([]), /no articles/);
assert.throws(() => buildSitemaps([fixture[6]]), /no articles/);

// Time-zone independent: same bytes under TZ=UTC and TZ=Pacific/Kiritimati.
const dumpUnder = (tz) => {
  const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), "--dump"], {
    env: { ...process.env, TZ: tz },
    encoding: "utf8",
    maxBuffer: 1 << 26,
  });
  assert.equal(r.status, 0, `child under TZ=${tz} failed: ${r.stderr}`);
  return r.stdout;
};
const utc = dumpUnder("UTC");
assert.equal(utc, dumpUnder("Pacific/Kiritimati"), "TZ independence");
assert.deepEqual(JSON.parse(utc), files, "child output equals parent output");

console.log("check:snapshot: all assertions passed");
