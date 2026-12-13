// Fails when two paths differ only by letter case: they clash on
// case-insensitive disks (macOS, Windows) even though Linux builds pass.
import { readdirSync } from "node:fs";
import { join, relative, extname, basename } from "node:path";
import { exit } from "node:process";

const root = join(import.meta.dirname, "..");
const SKIP = new Set(["node_modules", "dist", "dist-worker"]);
const MODULE_EXT = new Set([".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs", ".json"]);
const clashes = [];

// Items are [name, label]; report pairs whose names are equal ignoring case only.
function collide(items) {
  const seen = new Map();
  for (const [name, label] of items) {
    const key = name.toLowerCase();
    for (const [otherName, otherLabel] of seen.get(key) ?? [])
      if (otherName !== name) clashes.push([otherLabel, label]);
    seen.set(key, [...(seen.get(key) ?? []), [name, label]]);
  }
}

const allPaths = [];
function walk(dir) {
  const entries = readdirSync(dir, { withFileTypes: true }).filter(
    (e) => !e.name.startsWith(".") && !SKIP.has(e.name),
  );
  const rel = (e) => relative(root, join(dir, e.name));
  for (const e of entries) allPaths.push([rel(e), rel(e)]);
  // Same folder, module files whose names minus extension differ only by case.
  collide(
    entries
      .filter((e) => e.isFile() && MODULE_EXT.has(extname(e.name)))
      .map((e) => [join(dir, basename(e.name, extname(e.name))), rel(e)]),
  );
  for (const e of entries) if (e.isDirectory()) walk(join(dir, e.name));
}
for (const top of ["src", "worker", "scripts"]) walk(join(root, top));
collide(allPaths);

if (clashes.length === 0) {
  console.log("check-case: OK, no case-only name collisions");
} else {
  for (const [a, b] of clashes) console.error(`  ${a}  <->  ${b}`);
  console.error("These clash on case-insensitive disks (macOS, Windows); rename one of each pair.");
  exit(1);
}
