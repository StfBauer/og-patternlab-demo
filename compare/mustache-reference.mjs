// Renders the kit's original Mustache templates and data with mustache.js, the way Pattern Lab does, and compares
// each pattern with the Pattern Dump build. A reference that is the same kit, so a difference is Pattern Dump's (or
// the migration's), never the 2016 live demo's.
//
// What it does as Pattern Lab does: partials by shorthand (first folder and name, numbers dropped), a style modifier
// (`{{> atoms-logo:c-logo-link__img }}`) sets `styleModifier` for that partial, and a pattern's data (and a
// variant's) is merged over the global data with lodash's merge (objects deeply, arrays item by item).
// What it leaves out: `link.`paths, so links and ids are compared loosely, as in markup-diff.mjs.
// Usage: node compare/mustache-reference.mjs <kit _patterns> <kit _data> <dist>
import Mustache from "mustache";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
const [kit, kitData, dist] = process.argv.slice(2);

const isObj = v => v && typeof v === "object" && !Array.isArray(v);
const clone = v => JSON.parse(JSON.stringify(v));
const merge = (a, b) => {
  if (Array.isArray(a) && Array.isArray(b)) return b.map((v, i) => i < a.length && (isObj(v) || Array.isArray(v)) ? merge(a[i], v) : clone(v)).concat(clone(a.slice(b.length)));
  const o = clone(a);
  for (const [k, v] of Object.entries(b)) o[k] = (isObj(v) && isObj(o[k])) || (Array.isArray(v) && Array.isArray(o[k])) ? merge(o[k], v) : clone(v);
  return o;
};
const global = readdirSync(kitData).filter(f => f.endsWith(".json")).reduce((d, f) => merge(d, JSON.parse(readFileSync(join(kitData, f), "utf8"))), {});

const files = [];
const walk = d => { for (const e of readdirSync(d)) { const p = join(d, e); statSync(p).isDirectory() ? walk(p) : p.endsWith(".mustache") && files.push(p.slice(kit.length + 1)); } };
walk(kit);
const handle = f => { const parts = f.slice(0, -9).split("/"); return `${parts[0]}-${parts.at(-1)}`.replace(/(^|-)\d+-/g, "$1"); };
const source = new Map(files.map(f => [handle(f), readFileSync(join(kit, f), "utf8")]));

// Pattern Lab expands includes before rendering; a style modifier becomes the partial's styleModifier.
const expand = (src, depth = 0) => depth > 12 ? src : src.replace(/\{\{>\s*([\w-]+)(?::([\w-]+))?\s*\}\}/g, (m, h, mod) => {
  if (!source.has(h)) return m;
  let p = source.get(h);
  if (mod) p = p.replace(/\{\{\s*styleModifier\s*\}\}/g, mod);
  return expand(p, depth + 1);
});

const body = html => html.match(/<body[^>]*>([\s\S]*?)<script/)?.[1] ?? html;
const norm = s => s.replace(/<!--[\s\S]*?-->/g, "").replace(/(\.\.\/)+(images|fonts|css)\/|\/assets\/(images|fonts|css)\//g, "@$2$3/")
  .replace(/&#x27;|&#39;/g, "'").replace(/&#x3D;|&#61;/g, "=").replace(/&#x60;|&#96;/g, "`").replace(/&#x2F;/g, "/")
  .replace(/\s(href|id|for|action)=(".*?"|'.*?')/g, "").replace(/'/g, '"')
  .replace(/<(\w+)((?:\s[\w-]+="[^"]*")*)\s*(\/?)>/g, (m, t, at, sl) => `<${t}${(at.match(/\s[\w-]+="[^"]*"/g) || []).sort().join("")}${sl}>`)
  .replace(/\s+/g, " ").replace(/> </g, "><").trim();

let same = 0, total = 0;
const check = (id, tpl, data) => {
  total++;
  const pd = join(dist, "preview", id, "index.html");
  if (!existsSync(pd)) { console.log(`MISSING in PD  ${id}`); return; }
  const a = norm(Mustache.render(expand(tpl), data, {}, { escape: s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]) }));
  const b = norm(body(readFileSync(pd, "utf8")));
  if (a === b) { same++; return; }
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  console.log(`DIFFERS  ${id}\n  mustache: …${a.slice(Math.max(0, i - 80), i + 120)}\n  pd:       …${b.slice(Math.max(0, i - 80), i + 120)}`);
};
for (const f of files.sort()) {
  const id = f.slice(0, -9);
  const own = f.replace(/\.mustache$/, ".json");
  const data = existsSync(join(kit, own)) ? merge(global, JSON.parse(readFileSync(join(kit, own), "utf8"))) : global;
  const tpl = readFileSync(join(kit, f), "utf8");
  check(id, tpl, data);
  const dir = join(kit, f.split("/").slice(0, -1).join("/")), base = f.split("/").at(-1).slice(0, -9);
  for (const v of readdirSync(dir).filter(x => x.startsWith(`${base}~`) && x.endsWith(".json")))
    check(`${id}~${v.slice(base.length + 1, -5)}`, tpl, merge(data, JSON.parse(readFileSync(join(dir, v), "utf8"))));
}
console.log(`${same} of ${total} the same as Mustache (links and ids compared loosely)`);
