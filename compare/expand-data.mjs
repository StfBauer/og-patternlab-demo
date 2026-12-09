// Writes into the demo's data what Mustache would have looked up from the enclosing data.
//
// Mustache resolves a name through every enclosing context, so the demo's lists are empty items
// (`"mediaList": [{}, {}, {}]`) that show the root's `url`, `headline`, `imgSquare`. Handlebars looks a name up in
// the current context only. This script fills, wherever a name is missing:
//   - every item of an array, and every object, stored under a name the templates open as a section ({{# name }}),
//   - with each name the templates read, taken from the root data the pattern renders with.
// For a page the root is the global data with the page's JSON (and a variant's) merged over it, as Pattern Lab and
// Pattern Dump both merge it; what a page fills differently from the global data is written into the page's JSON.
// It approximates Mustache's context stack with two levels (the item, then the root), which covers this demo.
// Usage: node compare/expand-data.mjs   (rewrites src/data/data.json and src/patterns/04-pages/*.json)
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const patterns = "src/patterns", dataFile = "src/data/data.json", pagesDir = join(patterns, "04-pages");
// Templates by handle (first folder and file name, numbers dropped), as Pattern Lab and Pattern Dump include them.
const templates = new Map();
const walk = d => { for (const e of readdirSync(d)) { const p = join(d, e); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith(".hbs")) { const parts = p.slice(patterns.length + 1, -4).split("/"); templates.set(`${parts[0]}-${parts.at(-1)}`.replace(/(^|-)\d+-/g, "$1"), readFileSync(p, "utf8")); } } };
walk(patterns);
const keywords = new Set(["if", "else", "each", "unless", "with", "this", "styleModifier"]);
// Names a piece of template reads in its own context: following the partials it includes (they render in the same
// context), but not inside a nested section, whose names belong to that section's context. The nested section's own
// name is read here.
const nested = /\{\{#\s*([A-Za-z_][\w-]*)\s*\}\}[\s\S]*?\{\{\/\s*\1\s*\}\}/g;
const readIn = (src, seen = new Set()) => {
  let flat = src, prev;
  do { prev = flat; flat = flat.replace(nested, (m, n) => keywords.has(n) ? m.replace(/^\{\{#\s*\w+[^}]*\}\}|\{\{\/\s*\w+\s*\}\}$/g, "") : `{{${n}}}`); } while (flat !== prev);
  const out = new Set([...flat.matchAll(/\{\{\{?\s*[#^]?\s*([A-Za-z_][\w-]*)/g)].map(m => m[1]).filter(n => !keywords.has(n)));
  for (const [, h] of flat.matchAll(/\{\{>\s*"?([\w~-]+)/g)) if (!seen.has(h) && templates.has(h)) { seen.add(h); for (const n of readIn(templates.get(h), new Set(seen))) out.add(n); }
  return out;
};
// For each section name, the names read inside its block, in any template.
const sections = new Map();
for (const src of templates.values()) for (const m of src.matchAll(/\{\{#\s*([A-Za-z_][\w-]*)\s*\}\}([\s\S]*?)\{\{\/\s*\1\s*\}\}/g)) {
  if (keywords.has(m[1])) continue;
  const set = sections.get(m[1]) ?? new Set();
  for (const n of readIn(m[2])) set.add(n);
  sections.set(m[1], set);
}

const isObj = v => v && typeof v === "object" && !Array.isArray(v);
const clone = v => JSON.parse(JSON.stringify(v));
// Pattern Lab merges a pattern's data over the global data with lodash's merge: objects deeply, and arrays item by
// item, so a page's list keeps what the global list's items have and the page's don't (`styleModifier: "small"`).
// Pattern Dump replaces arrays, so the merged items are written into the page's data.
const merge = (a, b) => {
  if (Array.isArray(a) && Array.isArray(b)) return b.map((v, i) => i < a.length && (isObj(v) || Array.isArray(v)) ? merge(a[i], v) : clone(v)).concat(clone(a.slice(b.length)));
  const o = clone(a);
  for (const [k, v] of Object.entries(b)) o[k] = (isObj(v) && isObj(o[k])) || (Array.isArray(v) && Array.isArray(o[k])) ? merge(o[k], v) : clone(v);
  return o;
};

// Fills `obj` (a section's context) from `root`, then the sections inside it.
const fill = (obj, name, root, depth) => {
  if (depth > 4) return obj;
  // A section whose value is true or a string keeps the enclosing context, so what it reads is read here too.
  const want = new Set();
  const add = nm => { for (const n of sections.get(nm) ?? []) { if (want.has(n)) continue; want.add(n); const v = n in obj ? obj[n] : root[n]; if (sections.has(n) && v && typeof v !== "object") add(n); } };
  add(name);
  for (const n of want) if (n !== name && !(n in obj) && n in root) obj[n] = clone(root[n]);
  for (const [k, v] of Object.entries(obj)) if (sections.has(k) && k !== name) visit(v, k, root, depth + 1);
  return obj;
};
const visit = (v, name, root, depth) => {
  if (Array.isArray(v)) v.forEach(item => isObj(item) && fill(item, name, root, depth));
  else if (isObj(v)) fill(v, name, root, depth);
};
const expand = root => { const out = clone(root); for (const [k, v] of Object.entries(out)) if (sections.has(k)) visit(v, k, root, 0); return out; };

const global = JSON.parse(readFileSync(dataFile, "utf8"));
const globalFilled = expand(global);
writeFileSync(dataFile, JSON.stringify(globalFilled, null, 2) + "\n");
let changed = 0;

const pageFiles = (existsSync(pagesDir) ? readdirSync(pagesDir) : []).filter(f => f.endsWith(".json")).sort((a, b) => a.includes("~") - b.includes("~"));
const originals = Object.fromEntries(pageFiles.map(f => [f, JSON.parse(readFileSync(join(pagesDir, f), "utf8"))]));
for (const f of pageFiles) {
  const own = originals[f];
  const base = f.includes("~") ? merge(global, originals[f.replace(/~.*\.json$/, ".json")]) : global;
  const root = merge(base, own);
  const filled = expand(root);
  // Keep the page's own keys, and add every section whose filled value differs from what the global data gives.
  const baseFilled = f.includes("~") ? expand(base) : globalFilled;
  const out = clone(own);
  for (const k of Object.keys(filled)) {
    if (!sections.has(k)) continue;
    if (k in own || JSON.stringify(filled[k]) !== JSON.stringify(baseFilled[k])) out[k] = filled[k];
  }
  if (JSON.stringify(out) !== JSON.stringify(own)) changed++;
  writeFileSync(join(pagesDir, f), JSON.stringify(out, null, 2) + "\n");
}
console.log(`sections: ${[...sections].map(([k, v]) => `${k}(${[...v].join(",")})`).join(" ")}\npage files changed: ${changed} of ${pageFiles.length}`);
