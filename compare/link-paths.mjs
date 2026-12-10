// Gives Pattern Lab's `link.` paths Pattern Dump addresses.
//
// Pattern Lab resolves `link.<handle>` (in a template, `{{ link.pages-about }}`; in data, the string
// "link.pages-about") to that pattern's page. Pattern Dump has no such alias. Its own address for a pattern is the
// workbench address `/<id>/`. A link to it clicked in the workbench's Stage opens that pattern in the workbench; a
// link to a preview address (`/preview/<id>/`) would replace the whole workbench with the bare preview. Opened on
// its own, a preview's link opens the workbench at that pattern. A build under a base path doesn't move workbench
// addresses written in markup (it moves /preview/ and /assets/ ones), so this project is built at the root.
//
// This script, run after adding or renaming a pattern:
//   - writes src/data/link.json: { "link": { "<handle>": "/<id>/" } } for every pattern, from the patterns
//     folder, with Pattern Dump's handle rule (first folder and name, numbers dropped), so a template's
//     {{ link.pages-about }} reads it from the global data;
//   - replaces each "link.<handle>" string in the data with the same address.
// The workbench's base path (build.basePath, such as /workbench/) goes before each address.
// Usage: node compare/link-paths.mjs [base path]
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const patterns = "src/patterns";
const base = (process.argv[2] ?? "/").replace(/\/?$/, "/");
const link = {};
const walk = d => {
  for (const e of readdirSync(d)) {
    const p = join(d, e);
    if (statSync(p).isDirectory()) { walk(p); continue; }
    if (!p.endsWith(".hbs") || e.includes("~")) continue;
    const id = p.slice(patterns.length + 1, -4).replace(/\/([^/]+)\/\1$/, "/$1");
    const parts = id.split("/");
    link[`${parts[0]}-${parts.at(-1)}`.replace(/(^|-)\d+-/g, "$1")] = `${base}${id}/`;
  }
};
walk(patterns);
const sorted = Object.fromEntries(Object.entries(link).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync("src/data/link.json", JSON.stringify({ link: sorted }, null, 2) + "\n");

const files = ["src/data/data.json", ...readdirSync(join(patterns, "04-pages")).filter(f => f.endsWith(".json")).map(f => join(patterns, "04-pages", f))];
// The data holds "link.<handle>" as Pattern Lab wrote it, or an address this script wrote before, under any base.
const byId = Object.fromEntries(Object.values(link).map(a => [a.slice(base.length, -1), a]));
let replaced = 0;
const missing = new Set();
for (const f of files) {
  const text = readFileSync(f, "utf8");
  const out = text
    .replace(/"link\.([a-z0-9-]+)"/g, (m, h) => {
      if (!link[h]) { missing.add(h); return m; }
      replaced++;
      return JSON.stringify(link[h]);
    })
    .replace(/"\/(?:[a-z0-9-]+\/)*?(\d\d-[a-z0-9-]+\/[a-z0-9~/-]+?)\/"/g, (m, id) => {
      if (!byId[id] || JSON.stringify(byId[id]) === m) return m;
      replaced++;
      return JSON.stringify(byId[id]);
    });
  if (out !== text) writeFileSync(f, out);
}
console.log(`${Object.keys(link).length} patterns in src/data/link.json, ${replaced} data strings written` +
  (missing.size ? `; no pattern for: ${[...missing].join(", ")}` : ""));
