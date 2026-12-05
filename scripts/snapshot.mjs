// Writes the sitemap files into dist/ from the live canisters (NIC-1162).
// Run by prepare-prod-upload.sh after the production build. Nothing is
// written unless every read and the whole build succeeded.
import { existsSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

function fail(message) {
  console.error(`Sitemap snapshot failed: ${String(message).replace(/\s+/g, " ").trim().slice(0, 400)}`);
  process.exit(1);
}

if (!existsSync(join(dist, "index.html"))) {
  fail("dist/index.html is missing - run the production build first");
}

try {
  const load = async (name) =>
    (await runnerImport(join(root, "scripts/snapshot", name), { configFile: false, root })).module;
  const { collectRecords } = await load("collect.ts");
  const { buildSitemaps } = await load("sitemap.ts");

  const records = await collectRecords();
  const files = buildSitemaps(records);

  for (const name of readdirSync(dist)) {
    if (/^sitemap.*\.xml$/.test(name)) rmSync(join(dist, name));
  }
  for (const { file, xml } of files) writeFileSync(join(dist, file), xml);

  const count = (name) => (files.find((f) => f.file === name)?.xml.match(/<url>/g) ?? []).length;
  const articleFiles = files.filter((f) => f.file.startsWith("sitemap-articles-"));
  const articles = articleFiles.reduce((n, f) => n + (f.xml.match(/<url>/g) ?? []).length, 0);
  console.log(
    `Sitemap: ${articles} articles (${articleFiles.length} file${articleFiles.length === 1 ? "" : "s"}), ${count("sitemap-writers.xml")} writers, ${count("sitemap-publications.xml")} publications -> dist/sitemap.xml`,
  );
} catch (e) {
  fail(e instanceof Error ? e.message : e);
}
